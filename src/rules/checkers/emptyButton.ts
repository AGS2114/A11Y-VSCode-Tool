/**
 * Accessibility Checker - Empty button
 *
 * Purpose:
 * Detects <button> elements that do not contain accessible content. A button
 * without text or accessible labeling (aria-label, aria-labelledby, title) is
 * invisible to assistive technologies and violates WCAG 2.1 Success Criterion 4.1.2
 *
 * Detection strategy:
 * 1. Scans each line for <button> opening tags using ElementPatterns.BUTTON
 * 2. Collects the full button content up to the closing </button> tag (or up to 50 lines to avoid runaway scanning)
 * 3. Checks for accessible labeling attributes: aria-label, aria-labelledby, or title
 * 4. Locates the actual opening and closing tag positions while accounting for JS/TSX expressions
 * 5. Strips inner HTML/JSX tags and normalises text to determine if any visible content exists
 * 6. If no visible or labeled content exists, creates and returns a VSCode Diagnostic for the button
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { ElementPatterns, AriaPatterns, AttributePatterns } from "../patterns";
import { severityFromString, stripTagsAndNormalise } from "../utils";

export function checkEmptyButton(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  // Only proceed if this line contains a <button> tag
  if (!ElementPatterns.BUTTON.test(lines[lineIndex])) return diagnostics;

  const btnStartLine = lineIndex;
  const btnStartCol = lines[lineIndex].search(ElementPatterns.BUTTON);
  let btnEndLine = lineIndex;
  let collectedText = "";
  let foundClosingTag = false;

  // Collect lines for this button up to the closing </button> tag
  for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
    const line = lines[i];
    collectedText += line + "\n";

    if (ElementPatterns.BUTTON_CLOSE.test(line)) {
      btnEndLine = i;
      foundClosingTag = true;
      break;
    }
  }

  if (!foundClosingTag) return diagnostics;

  // Check for explicit accessible labeling
  const hasAriaLabel = AriaPatterns.HAS_ARIA_LABEL.test(collectedText);
  const hasAriaLabelledBy =
    AriaPatterns.HAS_ARIA_LABELLEDBY.test(collectedText);
  const hasTitle = AttributePatterns.TITLE_ATTRIBUTE.test(collectedText);

  if (hasAriaLabel || hasAriaLabelledBy || hasTitle) {
    return diagnostics;
  }

  // Determine the opening tag end, skipping any string or JSX expressions
  const openingTagStart = collectedText.search(ElementPatterns.BUTTON);
  if (openingTagStart === -1) return diagnostics;

  let depth = 0;
  let inString = false;
  let stringChar = "";
  let openingTagEnd = -1;

  for (let i = openingTagStart + 7; i < collectedText.length; i++) {
    const char = collectedText[i];

    if (
      (char === '"' || char === "'" || char === "`") &&
      collectedText[i - 1] !== "\\"
    ) {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        inString = false;
      }
      continue;
    }

    if (inString) continue;

    if (char === "{") depth++;
    else if (char === "}") depth--;
    else if (char === ">" && depth === 0) {
      openingTagEnd = i;
      break;
    }
  }

  if (openingTagEnd === -1) return diagnostics;

  // Locates closing tag and extract inner content
  const closingTagStart = collectedText.toLowerCase().indexOf("</button>");
  if (closingTagStart === -1) return diagnostics;

  const innerContent = collectedText.slice(openingTagEnd + 1, closingTagStart);
  const visibleText = stripTagsAndNormalise(innerContent);

  // Create diagnostic if button has no visible or accessible content
  if (visibleText.length === 0) {
    const lastLine = lines[btnEndLine];
    const closingTagIndex = lastLine.indexOf("</button>");
    const btnEndCol =
      closingTagIndex !== -1 ? closingTagIndex + 9 : lastLine.length;

    const range = new vscode.Range(
      btnStartLine,
      btnStartCol,
      btnEndLine,
      btnEndCol,
    );
    const item = diagnosticsMessages["emptyButton"];
    const severity =
      options.severityOverrides?.["emptyButton"] ??
      severityFromString(diagnosticsMessages["emptyButton"].severity);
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
