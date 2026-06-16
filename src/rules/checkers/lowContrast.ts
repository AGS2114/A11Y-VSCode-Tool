/**
 * Accessibility Checker - Low color contrast
 *
 * Purpose:
 * Detects text with insufficient contrast against its background, which can
 * make content difficult to read for users with visual impairments. Ensures
 * compliance with WCAG contrast guidelines (minimum 4.5:1 for normal text)
 *
 * Detection strategy:
 * 1. Skips lines marked with TODO to avoid false positives
 * 2. Extracts inline style objects from JSX (style={{ ... }})
 * 3. Parses 'foreground color' (colour) and 'background color' (backgroundColour, defaults to white)
 * 4. Computes relative luminance of foreground and background colors
 * 5. Calculates contrast ratio and flags if below 4.5:1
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

export function checkLowContrast(
  line: string,
  lineIndex: number,
  options: A11yCheckOptions,
  lines?: string[],
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  // Skip lines explicitly marked as TODO for low contrast
  if (lines && lineIndex > 0) {
    const prevLine = lines[lineIndex - 1];
    if (/TODO:\s*Low contrast/i.test(prevLine)) return diagnostics;
  }

  // Extract inline style object
  let styleMatch = line.match(/style\s*=\s*\{\{([^}]+)\}\}/);
  let styleContent = styleMatch ? styleMatch[1] : "";
  let styleMatchStart = styleMatch ? line.indexOf(styleMatch[0]) : -1;
  let styleMatchEnd = styleMatch ? styleMatchStart + styleMatch[0].length : -1;

  // Handle multi-line style objects
  if (!styleMatch && lines && /style\s*=\s*\{\{/.test(line)) {
    const openMatch = line.match(/style\s*=\s*\{\{/);
    if (openMatch) {
      styleMatchStart = line.indexOf(openMatch[0]);
      let collected = line.substring(styleMatchStart + openMatch[0].length);

      for (
        let i = lineIndex + 1;
        i < Math.min(lines.length, lineIndex + 30);
        i++
      ) {
        const scanLine = lines[i];
        const closeIdx = scanLine.indexOf("}}");
        if (closeIdx !== -1) {
          collected += " " + scanLine.substring(0, closeIdx);
          styleMatchEnd = -1;
          styleContent = collected;
          break;
        } else {
          collected += " " + scanLine;
        }
      }
    }
  }

  if (!styleContent) return diagnostics;

  // Extract foreground and background colours
  const colorMatch = styleContent.match(/color:\s*["']([^"']+)["']/);
  const bgMatch = styleContent.match(/backgroundColor:\s*["']([^"']+)["']/);
  if (!colorMatch) return diagnostics;

  const foreground = colorMatch[1].trim();
  const background = bgMatch ? bgMatch[1].trim() : "#ffffff";

  const fgColor = parseColor(foreground);
  const bgColor = parseColor(background);
  if (!fgColor || !bgColor) return diagnostics;

  // Compute contrast ratio
  const fgLuminance = calculateLuminance(fgColor.r, fgColor.g, fgColor.b);
  const bgLuminance = calculateLuminance(bgColor.r, bgColor.g, bgColor.b);
  const ratio = calculateContrastRatio(fgLuminance, bgLuminance);

  // Flag low contrast
  if (ratio < 4.5) {
    const start =
      styleMatchStart >= 0 ? styleMatchStart : line.indexOf("style");
    const end = styleMatchEnd >= 0 ? styleMatchEnd : start + line.trim().length;

    const item = diagnosticsMessages["lowContrast"];
    const severity =
      options.severityOverrides?.["lowContrast"] ??
      severityFromString(diagnosticsMessages["lowContrast"].severity);

    const diagnostic = new vscode.Diagnostic(
      new vscode.Range(lineIndex, start, lineIndex, end),
      `${item.message} (ratio: ${ratio.toFixed(2)}:1, minimum 4.5:1)`,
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
