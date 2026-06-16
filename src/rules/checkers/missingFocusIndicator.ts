/**
 * Accessibility Checker - Missing Focus Indicator
 *
 * Purpose:
 * Detects styles that remove the default focus outline (outline: none) but do not
 * provide an alternative visual indicator (like border, box-shadow, background, or Tailwind focus classes)
 *
 * Detection Strategies:
 * 1. Plain CSS rules:
 *    - Search for `outline: none` or global CSS resets.
 *    - Scan nearby lines for alternative indicators within the same rule.
 * 2. JSX inline styles:
 *    - Search for `outline: 'none'` or equivalent inside `style={{ ... }}` blocks.
 *    - Scan the style content for alternative visual indicators.
 * 3. Tailwind utility classes:
 *    - Detect `focus:outline-none` classes.
 *    - Check for presence of alternative Tailwind focus utilities.
 *
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { StylePatterns } from "../patterns";
import { severityFromString } from "../utils";

export function checkMissingFocusIndicator(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  // Plain CSS detection
  let match;
  while ((match = StylePatterns.OUTLINE_NONE.exec(line)) !== null) {
    const matchStart = match.index;
    const matchEnd = match.index + match[0].length;

    let hasFocusSelector = false;
    let ruleStartLine = lineIndex;
    let ruleStartCol = 0;

    // Look backward for selector or global outline reset
    for (let i = lineIndex; i >= Math.max(0, lineIndex - 10); i--) {
      const checkLine = lines[i];
      if (StylePatterns.FOCUS_SELECTOR.test(checkLine)) {
        hasFocusSelector = true;
        ruleStartLine = i;
        const selectorMatch = checkLine.match(/^\s*/);
        ruleStartCol = selectorMatch ? selectorMatch[0].length : 0;
        break;
      }
      if (StylePatterns.OPENING_BRACE.test(checkLine)) {
        ruleStartLine = i;
        const beforeBrace = checkLine.substring(0, checkLine.indexOf("{"));
        const selectorMatch = beforeBrace.match(/^\s*/);
        ruleStartCol = selectorMatch ? selectorMatch[0].length : 0;

        if (StylePatterns.GLOBAL_OUTLINE_RESET_SELECTOR.test(beforeBrace)) {
          hasFocusSelector = true;
        }
        break;
      }
      if (StylePatterns.CLOSING_BRACE.test(checkLine) && i < lineIndex) break;
    }

    if (hasFocusSelector) {
      let hasAlternative = false;
      let ruleEndLine = lineIndex;
      let ruleEndCol = line.length;

      // Look forward for closing brace of rule
      for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 10); i++) {
        if (StylePatterns.CLOSING_BRACE.test(lines[i])) {
          ruleEndLine = i;
          const braceIndex = lines[i].indexOf("}");
          ruleEndCol = braceIndex + 1;
          break;
        }
      }

      // Check for alternative focus indicators within rule
      for (let i = ruleStartLine; i <= ruleEndLine; i++) {
        const checkLine = lines[i];
        if (i === lineIndex) continue;
        if (
          StylePatterns.BORDER.test(checkLine) ||
          StylePatterns.BOX_SHADOW.test(checkLine) ||
          StylePatterns.BACKGROUND.test(checkLine) ||
          StylePatterns.BACKGROUND_COLOR.test(checkLine)
        ) {
          hasAlternative = true;
          break;
        }
      }

      if (!hasAlternative) {
        const item = diagnosticsMessages["missingFocusIndicator"];
        const range = new vscode.Range(
          ruleStartLine,
          ruleStartCol,
          ruleEndLine,
          ruleEndCol,
        );
        const severity =
          options.severityOverrides?.["missingFocusIndicator"] ??
          severityFromString(
            diagnosticsMessages["missingFocusIndicator"].severity,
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

  // JSX inline styles detection
  let jsxMatch;
  while ((jsxMatch = StylePatterns.JSX_OUTLINE_NONE.exec(line)) !== null) {
    let isInStyleBlock = false;
    let styleStartLine = lineIndex;
    let styleStartCol = 0;

    for (let i = lineIndex; i >= Math.max(0, lineIndex - 5); i--) {
      const checkLine = lines[i];
      if (StylePatterns.JSX_STYLE_BLOCK.test(checkLine)) {
        isInStyleBlock = true;
        styleStartLine = i;
        const styleMatch = checkLine.match(/style\s*=/);
        styleStartCol = styleMatch ? styleMatch.index! : 0;
        break;
      }
      if (StylePatterns.DOUBLE_CLOSING_BRACE.test(checkLine) && i < lineIndex)
        break;
    }

    if (isInStyleBlock) {
      let styleEndLine = lineIndex;
      let styleEndCol = line.length;
      let foundEnd = false;

      for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 5); i++) {
        if (StylePatterns.DOUBLE_CLOSING_BRACE.test(lines[i])) {
          styleEndLine = i;
          const closingIndex = lines[i].indexOf("}}");
          styleEndCol = closingIndex + 2;
          foundEnd = true;
          break;
        }
      }

      let styleContent = "";
      for (let i = styleStartLine; i <= styleEndLine; i++) {
        styleContent += lines[i] + " ";
      }

      const hasAlternative =
        StylePatterns.BORDER.test(styleContent) ||
        StylePatterns.JSX_BOX_SHADOW.test(styleContent) ||
        StylePatterns.BACKGROUND.test(styleContent);

      if (!hasAlternative && foundEnd) {
        const item = diagnosticsMessages["missingFocusIndicator"];
        const range = new vscode.Range(
          styleStartLine,
          styleStartCol,
          styleEndLine,
          styleEndCol,
        );
        const severity =
          options.severityOverrides?.["missingFocusIndicator"] ??
          severityFromString(
            diagnosticsMessages["missingFocusIndicator"].severity,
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

  // Tailwind utility classes detection
  let tailwindMatch;
  while (
    (tailwindMatch = StylePatterns.TAILWIND_CLASSNAME.exec(line)) !== null
  ) {
    const classNames = tailwindMatch[1];
    if (StylePatterns.TAILWIND_FOCUS_OUTLINE_NONE.test(classNames)) {
      const hasAlternative =
        StylePatterns.TAILWIND_FOCUS_RING.test(classNames) ||
        StylePatterns.TAILWIND_FOCUS_BORDER.test(classNames) ||
        StylePatterns.TAILWIND_FOCUS_SHADOW.test(classNames) ||
        StylePatterns.TAILWIND_FOCUS_BG.test(classNames);

      if (!hasAlternative) {
        const item = diagnosticsMessages["missingFocusIndicator"];
        const range = new vscode.Range(
          lineIndex,
          tailwindMatch.index,
          lineIndex,
          tailwindMatch.index + tailwindMatch[0].length,
        );
        const severity =
          options.severityOverrides?.["missingFocusIndicator"] ??
          severityFromString(
            diagnosticsMessages["missingFocusIndicator"].severity,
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
