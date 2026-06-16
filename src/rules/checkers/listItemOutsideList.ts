/**
 * Accessibility Checker - List items outside of lists
 *
 * Purpose:
 * Detects <li> elements that are not nested inside a valid list container
 * (<ul> or <ol>). Ensures proper semantic structure so that assistive
 * technologies can accurately convey list information
 *
 * Detection strategy:
 * 1. Scans each line for <li> elements
 * 2. Checks preceding lines for valid parent list containers
 * 3. Flags <li> elements without a proper container or that appear after
 *    a closed list
 * 4. Highlights the full <li> element for the VSCode diagnostic
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { ElementPatterns } from "../patterns";
import { severityFromString } from "../utils";

export function checkListItemOutsideList(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  // Skip lines without <li> elements
  if (!ElementPatterns.LIST_ITEM.test(line)) return diagnostics;

  let match;
  while ((match = ElementPatterns.LIST_ITEM_GLOBAL.exec(line)) !== null) {
    const liStartLine = lineIndex;
    const liStartCol = match.index;

    let foundValidParent = false;
    let foundClosingList = false;

    // Look backward for valid list parent
    for (let i = lineIndex; i >= Math.max(0, lineIndex - 20); i--) {
      const prevLine = lines[i];

      if (
        ElementPatterns.LIST_CONTAINERS_CLOSE.test(prevLine) &&
        i < lineIndex
      ) {
        foundClosingList = true;
        break;
      }

      if (ElementPatterns.LIST_CONTAINERS.test(prevLine)) {
        foundValidParent = true;
        break;
      }

      if (
        ElementPatterns.STRUCTURAL_CONTAINERS.test(prevLine) &&
        i < lineIndex
      ) {
        break;
      }
    }

    if (!foundValidParent || foundClosingList) {
      // Determine end of <li> element for highlighting
      let liEndLine = lineIndex;
      let liEndCol = line.length;

      for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 20); i++) {
        const currentLine = lines[i];
        const closingMatch = currentLine.match(ElementPatterns.LIST_ITEM_CLOSE);
        if (closingMatch) {
          liEndLine = i;
          liEndCol = closingMatch.index! + closingMatch[0].length;
          break;
        }
      }

      const range = new vscode.Range(
        liStartLine,
        liStartCol,
        liEndLine,
        liEndCol,
      );
      const item = diagnosticsMessages["listItemOutsideList"];
      const severity =
        options.severityOverrides?.["listItemOutsideList"] ??
        severityFromString(diagnosticsMessages["listItemOutsideList"].severity);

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
