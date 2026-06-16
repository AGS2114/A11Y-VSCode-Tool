/**
 * Accessibility Checker - Missing Page Title
 *
 * Purpose:
 * Detects whether a <title> element exists within the <head> of the HTML/JSX
 * and whether it contains meaningful content
 *
 * Detection strategy:
 * 1. Locate the <head> start and end lines
 * 2. Search within <head> for a <title> element
 * 3. If no <title> is found, flag the <head> section
 * 4. If a <title> exists but is empty or contains generic content (e.g., "Untitled"),
 *    flag the <title> itself.
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { ElementPatterns, ContentPatterns } from "../patterns";
import { createDiagnostic, severityFromString } from "../utils";

export function checkMissingPageTitle(
  text: string,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const lines = text.split("\n");

  let headStartLine = -1;
  let headEndLine = -1;

  // Locate <head> section
  for (let i = 0; i < lines.length; i++) {
    if (ElementPatterns.HEAD.test(lines[i])) {
      headStartLine = i;
    }
    if (ElementPatterns.HEAD_CLOSE.test(lines[i]) && headStartLine !== -1) {
      headEndLine = i;
      break;
    }
  }

  if (headStartLine === -1) {
    // No <head> tag found
    return diagnostics;
  }

  // Search for <title> within <head>
  let titleLineIndex = -1;
  let titleContent = "";

  for (
    let i = headStartLine;
    i <= (headEndLine === -1 ? lines.length - 1 : headEndLine);
    i++
  ) {
    const strippedLine = lines[i]
      .replace(ContentPatterns.JSX_COMMENT, "")
      .replace(ContentPatterns.HTML_COMMENT, "");

    const titleMatch = strippedLine.match(/<title\b[^>]*>([^<]*)<\/title>/i);
    if (titleMatch) {
      titleLineIndex = i;
      titleContent = titleMatch[1].trim();
      break;
    }
  }

  // Case 1 - No <title> found - flag <head>
  if (titleLineIndex === -1) {
    const headLine = lines[headStartLine];
    const headMatch = headLine.match(ElementPatterns.HEAD);

    if (headMatch) {
      const startCol = headMatch.index || 0;
      const endLine = headEndLine !== -1 ? headEndLine : headStartLine;
      const endCol =
        headEndLine !== -1 ? lines[headEndLine].length : headLine.length;

      const item = diagnosticsMessages["missingPageTitle"];
      const severity =
        options.severityOverrides?.["missingPageTitle"] ??
        severityFromString(diagnosticsMessages["missingPageTitle"].severity);

      const range = new vscode.Range(headStartLine, startCol, endLine, endCol);
      const diagnostic = new vscode.Diagnostic(range, item.message, severity);
      diagnostic.source = "A11y Assistant";
      diagnostic.code = item.criterion;

      diagnostics.push(diagnostic);
    }
  }

  // Case 2 - <title> exists but is empty or generic
  else if (!titleContent || ContentPatterns.GENERIC_TITLES.test(titleContent)) {
    const titleLine = lines[titleLineIndex];
    const titleMatch = titleLine.match(ElementPatterns.TITLE);

    if (titleMatch) {
      const startCol = titleMatch.index || 0;
      diagnostics.push(
        createDiagnostic(
          "missingPageTitle",
          titleLineIndex,
          startCol,
          titleLine.length,
          options,
        ),
      );
    }
  }

  return diagnostics;
}
