/**
 * Accessibility Checker - Missing aria-expanded
 *
 * Purpose:
 * Detects <button> or <a> elements that appear to control expandable content
 * (based on keywords in their text content) but are missing the `aria-expanded` attribute
 *
 * Detection strategy:
 * 1. Finds <button> or <a> tags in the line
 * 2. Collects full tag content including multi-line elements
 * 3. Extracts inner text and strips nested tags/expressions
 * 4. Checks for keywords indicating expandable/collapsible behaviour
 * 5. Flags elements missing `aria-expanded`
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import {
  ElementPatterns,
  AttributePatterns,
  ContentPatterns,
  TagParser,
} from "../patterns";
import { severityFromString } from "../utils";

export function checkMissingAriaExpanded(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  // Search for <button> or <a> elements
  let match;
  while ((match = ElementPatterns.BUTTON_OR_ANCHOR.exec(line)) !== null) {
    const elementType = match[1].toLowerCase();
    const elementStartLine = lineIndex;
    const elementStartCol = match.index;

    // Extract full opening tag
    const openingTag = TagParser.extractOpeningTag(
      lines,
      elementStartLine,
      elementStartCol,
    );
    if (!openingTag.found || TagParser.isSelfClosing(openingTag.tag)) continue;

    // Find closing tag
    const closingPattern = new RegExp(`</${elementType}>`, "i");
    const closing = TagParser.findClosingTagDetailed(
      lines,
      openingTag.endLine,
      closingPattern,
      20,
    );
    if (!closing.found) continue;

    // Collect inner content
    let content = "";
    for (let i = openingTag.endLine; i <= closing.line; i++) {
      const currentLine = lines[i];
      if (i === openingTag.endLine && i === closing.line) {
        const endIdx = currentLine.indexOf(`</${elementType}>`);
        content += currentLine.substring(openingTag.endCol, endIdx);
      } else if (i === openingTag.endLine) {
        content += currentLine.substring(openingTag.endCol);
      } else if (i === closing.line) {
        const endIdx = currentLine.indexOf(`</${elementType}>`);
        content += currentLine.substring(0, endIdx);
      } else {
        content += currentLine;
      }
    }

    const textContent = TagParser.stripTagsAndExpressions(content);

    // Check if element seems expandable and lacks aria-expanded
    if (ContentPatterns.EXPANDABLE_KEYWORDS.test(textContent)) {
      const hasAriaExpanded = AttributePatterns.ARIA_EXPANDED.test(
        openingTag.tag,
      );
      if (!hasAriaExpanded) {
        const item = diagnosticsMessages["missingAriaExpanded"];
        const range = new vscode.Range(
          elementStartLine,
          elementStartCol,
          closing.line,
          closing.col,
        );
        const severity =
          options.severityOverrides?.["missingAriaExpanded"] ??
          severityFromString(
            diagnosticsMessages["missingAriaExpanded"].severity,
          );

        const diagnostic = new vscode.Diagnostic(range, item.message, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        if (severity === vscode.DiagnosticSeverity.Error) {
          diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
        }

        diagnostics.push(diagnostic);
      }
    }
  }

  return diagnostics;
}
