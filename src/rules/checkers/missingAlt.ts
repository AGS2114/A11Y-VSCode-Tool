/**
 * Accessibility Checker - Missing alt attribute
 *
 * Purpose:
 * Detects <img> elements without meaningful alternative text (`alt`) for screen readers. Ensures
 * images either have a non-empty alt attribute, an aria-label, or are hidden via aria-hidden
 *
 * Detection strategy:
 * 1. Identifies <img> tags across one or multiple lines
 * 2. Collects the full tag text for analysis
 * 3. Checks for:
 *    - Non-empty alt attribute (both HTML-style alt="..." and JSX-style alt={...})
 *    - aria-label presence
 *    - aria-hidden="true"
 * 4. Flags any <img> missing all of the above as a diagnostic
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { ElementPatterns, AriaPatterns } from "../patterns";
import { severityFromString } from "../utils";

export function checkMissingAlt(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  // Only process lines with <img> tags
  if (!ElementPatterns.IMAGE.test(lines[lineIndex])) return diagnostics;

  const imgStartLine = lineIndex;
  let imgEndLine = lineIndex;
  let collectedTag = "";
  const imgStartCol = lines[lineIndex].search(ElementPatterns.IMAGE);

  // Collect the full <img ... /> tag, respecting JSX expression depth so that
  // a `>` character inside a JSX attribute (e.g. src={a > b ? x : y}) does
  // not terminate collection early.
  let depth = 0;
  let foundClose = false;

  for (let i = lineIndex; i < lines.length && !foundClose; i++) {
    const currentLine = lines[i];
    const startJ = i === lineIndex ? imgStartCol : 0;

    for (let j = startJ; j < currentLine.length; j++) {
      const ch = currentLine[j];
      if (ch === "{") {
        depth++;
        continue;
      }
      if (ch === "}") {
        depth--;
        continue;
      }
      if (ch === ">" && depth === 0) {
        // Include everything up to and including this `>`
        collectedTag += currentLine.slice(startJ, j + 1);
        imgEndLine = i;
        foundClose = true;
        break;
      }
    }

    if (!foundClose) {
      collectedTag += currentLine.slice(startJ) + "\n";
    }
  }

  if (!foundClose) return diagnostics;

  const tagContent = collectedTag.trim();

  // Check for accessibility attributes
  const hasAriaLabel = AriaPatterns.HAS_ARIA_LABEL.test(tagContent);
  const hasAriaHidden = /aria-hidden\s*=\s*["']true["']/i.test(tagContent);

  // Check for alt attribute (either HTML-style or JSX-style) and ensure it's not just whitespace
  const htmlAltMatch = tagContent.match(/\balt\s*=\s*["']([^"']*)["']/i);
  const jsxAltMatch = tagContent.match(/\balt\s*=\s*\{([^}]*)\}/i);

  const hasAltAttribute = htmlAltMatch !== null || jsxAltMatch !== null;

  let isWhitespaceOnly = false;
  if (htmlAltMatch) {
    // Only HTML-style alts can be trivially inspected for whitespace-only values
    const altValue = htmlAltMatch[1];
    isWhitespaceOnly = altValue.length > 0 && altValue.trim().length === 0;
  }

  const hasValidAlt = hasAltAttribute && !isWhitespaceOnly;

  // If the image lacks a valid alt attribute, an aria-label, and isn't hidden via aria-hidden, flag it as a diagnostic
  if (!hasValidAlt && !hasAriaLabel && !hasAriaHidden) {
    // Determine the exact range of the <img> tag for accurate diagnostics
    const lastLine = lines[imgEndLine];
    let imgEndCol = lastLine.length;

    // Scan backwards from the end of the collected tag to find the actual closing `>` character,
    // accounting for any JSX expressions that might contain `>` characters.
    let scanDepth = 0;
    const scanFrom = imgEndLine === imgStartLine ? imgStartCol : 0;
    for (let j = scanFrom; j < lastLine.length; j++) {
      const ch = lastLine[j];
      if (ch === "{") {
        scanDepth++;
        continue;
      }
      if (ch === "}") {
        scanDepth--;
        continue;
      }
      if (ch === ">" && scanDepth === 0) {
        imgEndCol = j + 1;
        break;
      }
    }

    // Construct the diagnostic range for the entire <img> tag, spanning multiple lines if necessary
    const range = new vscode.Range(
      imgStartLine,
      imgStartCol,
      imgEndLine,
      imgEndCol,
    );

    const item = diagnosticsMessages["missingAlt"];
    const severity =
      options.severityOverrides?.["missingAlt"] ??
      severityFromString(diagnosticsMessages["missingAlt"].severity);

    const diagnostic = new vscode.Diagnostic(range, item.message, severity);
    diagnostic.source = "A11y Assistant";
    diagnostic.code = item.criterion;

    if (severity === vscode.DiagnosticSeverity.Error) {
      diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
    }

    diagnostics.push(diagnostic);
  }

  return diagnostics;
}
