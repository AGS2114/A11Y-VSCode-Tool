/**
 * Accessibility Checker - Missing Form Label
 *
 * Purpose:
 * Detects <select> and <textarea> elements that are missing an accessible label
 * This includes the absence of:
 * - `aria-label` attribute
 * - `aria-labelledby` attribute
 * - `id` (so it can be referenced by a <label>)
 *
 * Detection strategy:
 * 1. Finds <select> or <textarea> elements
 * 2. Extracts full opening tag (handles multi-line and JSX braces)
 * 3. Checks for label attributes or an id
 * 4. If missing, adds a diagnostic
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { AriaPatterns } from "../patterns";
import { severityFromString } from "../utils";

export function checkMissingFormLabel(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  // Only process select or textarea elements
  if (!/<(select|textarea)\b/i.test(lines[lineIndex])) return diagnostics;

  const elementStartLine = lineIndex;
  const elementStartCol = lines[lineIndex].search(/<(select|textarea)\b/i);

  let fullText = "";
  let elementEndLine = lineIndex;
  let elementEndCol = 0;
  let depth = 0;
  let foundClosing = false;

  // Capture full tag content, handling multi-line and JSX expressions
  for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
    const line = lines[i];
    for (let j = i === lineIndex ? elementStartCol : 0; j < line.length; j++) {
      const char = line[j];
      fullText += char;

      if (char === "{") depth++;
      if (char === "}") depth--;

      if (char === ">" && depth === 0) {
        elementEndLine = i;
        elementEndCol = j + 1;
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
  const hasId = /id\s*=/i.test(tagContent);

  // If no accessible label attributes or id are found, report a diagnostic
  if (!hasAriaLabel && !hasAriaLabelledBy && !hasId) {
    const range = new vscode.Range(
      elementStartLine,
      elementStartCol,
      elementEndLine,
      elementEndCol,
    );

    const item = diagnosticsMessages["missingFormLabel"];
    const severity =
      options.severityOverrides?.["missingFormLabel"] ??
      severityFromString(diagnosticsMessages["missingFormLabel"].severity);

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
