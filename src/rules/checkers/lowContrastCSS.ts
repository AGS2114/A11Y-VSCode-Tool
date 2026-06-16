/**
 * Accessibility Checker - Low contrast in CSS
 *
 * Purpose:
 * Detects CSS rules where the text color and background color have insufficient
 * contrast. Ensures adherence to WCAG guidelines (minimum 4.5:1 for normal text)
 *
 * Detection strategy:
 * 1. Skips lines marked with TODO for low contrast
 * 2. Looks for `color:` declarations within CSS rules
 * 3. Searches nearby lines in the same CSS rule for `background-color` or `background`
 * 4. Computes luminance of foreground and background colors and calculates contrast ratio
 * 5. Flags any declaration where the ratio is below 4.5:1
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import {
  parseColor,
  calculateLuminance,
  calculateContrastRatio,
  severityFromString,
} from "../utils";

export function checkLowContrastCSS(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  // Skip lines explicitly marked as TODO
  if (lineIndex > 0 && /TODO:\s*Low contrast/i.test(lines[lineIndex - 1])) {
    return diagnostics;
  }

  // Look for a color declaration on this line
  const colorMatch = line.match(/^\s*color:\s*([^;]+);/);
  if (!colorMatch) return diagnostics;

  const colorValue = colorMatch[1].trim();
  const colorStart = line.indexOf("color:");
  const colorEnd = line.indexOf(";", colorStart) + 1;

  // Find the CSS rule start
  let bgValue: string | null = null;
  let withinRule = false;
  let ruleStartLine = lineIndex;
  let ruleEndLine = lineIndex;

  for (let i = lineIndex; i >= Math.max(0, lineIndex - 15); i--) {
    const scanLine = lines[i];
    if (/\{/.test(scanLine)) {
      ruleStartLine = i;
      withinRule = true;
      break;
    }
    if (/\}/.test(scanLine)) break;
  }

  if (!withinRule) return diagnostics;

  // Search for a 'background-color' declaration within the same rule
  for (
    let i = ruleStartLine;
    i <= Math.min(lines.length - 1, ruleStartLine + 20);
    i++
  ) {
    const scanLine = lines[i];
    const bgMatch = scanLine.match(/^\s*background(?:-color)?:\s*([^;]+);/);
    if (bgMatch && !bgValue) bgValue = bgMatch[1].trim();
    if (/\}/.test(scanLine)) {
      ruleEndLine = i;
      break;
    }
  }

  if (!bgValue) return diagnostics;

  // Parse colors and calculate contrast ratio
  const fgColor = parseColor(colorValue);
  const bgColor = parseColor(bgValue);
  if (!fgColor || !bgColor) return diagnostics;

  const fgLuminance = calculateLuminance(fgColor.r, fgColor.g, fgColor.b);
  const bgLuminance = calculateLuminance(bgColor.r, bgColor.g, bgColor.b);
  const ratio = calculateContrastRatio(fgLuminance, bgLuminance);

  // Flag low contrast
  if (ratio < 4.5) {
    const item = diagnosticsMessages["lowContrast"];
    const severity =
      options.severityOverrides?.["lowContrast"] ??
      severityFromString(diagnosticsMessages["lowContrast"].severity);

    const diagnostic = new vscode.Diagnostic(
      new vscode.Range(lineIndex, colorStart, lineIndex, colorEnd),
      `${item.message} (ratio: ${ratio.toFixed(2)}:1, minimum 4.5:1). Background: ${bgValue}`,
      severity,
    );
    diagnostic.source = "A11y Assistant";
    diagnostic.code = item.criterion;

    if (severity === vscode.DiagnosticSeverity.Error) {
      diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
    }

    diagnostics.push(diagnostic);
  }

  return diagnostics;
}
