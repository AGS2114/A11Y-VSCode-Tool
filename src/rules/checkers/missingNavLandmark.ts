/**
 * Accessibility Checker - Missing Navigation Landmark
 *
 * Purpose:
 * Detects container elements (<header>, <footer>, <aside>, <div>, etc.)
 * that function as navigation areas but are missing proper ARIA roles
 * or semantic landmarks (role="navigation")
 *
 * Detection strategy:
 * 1. Identify container elements on the current line
 * 2. Skip elements that already have role="navigation" or are inside a <nav>
 * 3. Count links within the element to infer navigational purpose
 * 4. Optionally use class names (e.g., "nav") as a heuristic
 * 5. Flag the element if it appears to serve as navigation without a landmark
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import {
  ElementPatterns,
  AttributeExtractor,
  ClassNameMatcher,
  LandmarkPatterns,
} from "../patterns";
import { severityFromString } from "../utils";

export function checkMissingNavLandmark(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  let match;
  while ((match = ElementPatterns.CONTAINER_ELEMENTS.exec(line)) !== null) {
    const elementType = match[1].toLowerCase();
    const elementStartLine = lineIndex;
    const elementStartCol = match.index;

    const elementLine = line.substring(elementStartCol);
    const elementOpenTagEnd = elementLine.indexOf(">");

    // Skip if the element already has role="navigation"
    if (elementOpenTagEnd !== -1) {
      const elementOpenTag = elementLine.substring(0, elementOpenTagEnd + 1);
      if (LandmarkPatterns.ROLE_NAVIGATION_IN_TAG.test(elementOpenTag)) {
        continue;
      }
    }

    // Skip if inside a <nav> landmark
    let insideNav = false;
    for (let i = Math.max(0, lineIndex - 10); i < lineIndex; i++) {
      if (ElementPatterns.NAVIGATION.test(lines[i])) {
        insideNav = true;
        break;
      }
    }
    if (insideNav) continue;

    // Find closing tag and gather info about links
    const closingTagPattern = new RegExp(`</${elementType}>`, "i");
    let elementEndLine = lineIndex;
    let elementEndCol = line.length;
    let linkCount = 0;
    let hasNavClass = false;

    const className = AttributeExtractor.getClassName(line);
    if (className && ClassNameMatcher.isNavigation(className)) {
      hasNavClass = true;
    }

    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
      const currentLine = lines[i];

      if (ElementPatterns.ANCHOR_WITH_HREF.test(currentLine)) {
        linkCount++;
      }

      const closingMatch = currentLine.match(closingTagPattern);
      if (closingMatch && i > lineIndex) {
        elementEndLine = i;
        elementEndCol = closingMatch.index! + closingMatch[0].length;
        break;
      }
    }

    // Determine if element is likely navigation
    const isNavigation =
      linkCount >= 3 ||
      (linkCount >= 2 && hasNavClass) ||
      (linkCount >= 2 &&
        (elementType === "header" ||
          elementType === "footer" ||
          elementType === "aside"));

    if (isNavigation) {
      const range = new vscode.Range(
        elementStartLine,
        elementStartCol,
        elementEndLine,
        elementEndCol,
      );

      const item = diagnosticsMessages["missingNavLandmark"];
      const severity =
        options.severityOverrides?.["missingNavLandmark"] ??
        severityFromString(diagnosticsMessages["missingNavLandmark"].severity);

      const diagnostic = new vscode.Diagnostic(range, item.message, severity);
      diagnostic.source = "A11y Assistant";
      diagnostic.code = item.criterion;

      if (severity === vscode.DiagnosticSeverity.Error) {
        diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
      }

      diagnostics.push(diagnostic);
    }
  }

  return diagnostics;
}
