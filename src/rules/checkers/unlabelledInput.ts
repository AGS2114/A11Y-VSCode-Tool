/**
 * Accessibility Checker - Unlabelled Input
 *
 * Purpose:
 * Detects form input elements that lack accessible labels. Inputs without
 * labels are problematic for screen readers and keyboard navigation
 *
 * Detection strategy:
 * 1. Identify input elements using `ElementPatterns.FORM_INPUTS` regex
 * 2. Collect the full tag content, handling multiline and JSX expressions
 * 3. Check for accessible labeling:
 *    - aria-label attribute
 *    - aria-labelledby attribute
 *    - id attribute (assumes associated label exists)
 *    - type="hidden" inputs are ignored
 * 4. If no label-related attributes exist, create a diagnostic covering the
 *    full input element with default severity or overrides
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { ElementPatterns, AriaPatterns } from "../patterns";
import { severityFromString } from "../utils";

export function checkUnlabelledInput(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  // Check if the current line contains an input element
  if (!ElementPatterns.FORM_INPUTS.test(lines[lineIndex])) return diagnostics;

  const inputStartCol = lines[lineIndex].search(ElementPatterns.FORM_INPUTS);

  let fullText = "";
  let depth = 0;
  let foundClosing = false;

  // Search forward for the end of the input tag, accounting for multiline and JSX
  for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
    const line = lines[i];

    for (let j = i === lineIndex ? inputStartCol : 0; j < line.length; j++) {
      const char = line[j];
      fullText += char;

      if (char === "{") depth++;
      if (char === "}") depth--;

      if (char === ">" && depth === 0) {
        foundClosing = true;
        break;
      }
    }

    if (foundClosing) break;
    fullText += "\n";
  }

  if (!foundClosing) return diagnostics;

  const tagContent = fullText.trim();

  const hasAriaLabel = AriaPatterns.HAS_ARIA_LABEL.test(tagContent);
  const hasAriaLabelledBy = AriaPatterns.HAS_ARIA_LABELLEDBY.test(tagContent);
  const hasId = /\bid\s*=/i.test(tagContent);
  const isHidden = /type\s*=\s*["']hidden["']/i.test(tagContent);

  // If no accessible label attributes are found and the input is not hidden, create a diagnostic
  if (!hasAriaLabel && !hasAriaLabelledBy && !hasId && !isHidden) {
    const tagNameMatch = tagContent.match(/^<([a-zA-Z][a-zA-Z0-9]*)/);
    const tagNameLength = tagNameMatch ? tagNameMatch[0].length : 1;

    const range = new vscode.Range(
      lineIndex,
      inputStartCol,
      lineIndex,
      inputStartCol + tagNameLength,
    );

    const item = diagnosticsMessages["unlabelledInput"];
    const severity =
      options.severityOverrides?.["unlabelledInput"] ??
      severityFromString(diagnosticsMessages["unlabelledInput"].severity);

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
