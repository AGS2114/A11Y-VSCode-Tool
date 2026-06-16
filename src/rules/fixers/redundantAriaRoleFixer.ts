/**
 * Accessibility Fixer - Redundant ARIA Role
 *
 * Purpose:
 * Provides a code action to remove role attributes that duplicate the implicit ARIA
 * role of their host element (e.g. role="button" on a <button>, role="navigation"
 * on a <nav>). Redundant roles add noise to the accessibility tree without providing
 * any additional information to assistive technologies.
 *
 * Fix strategy:
 * 1. Scans forward from the flagged line, searching for the first line that contains
 *    a role attribute in either HTML ("value") or JSX ({value}) syntax
 * 2. Removes the role attribute and cleans up any whitespace left immediately before
 *    the closing > or /> to keep the tag well-formed
 * 3. If the removal leaves a line containing only whitespace, deletes the line entirely
 *    rather than leaving a blank line in the source
 * 4. Stops scanning when the role is found or when a standalone closing > or /> is
 *    encountered, to avoid walking past the opening tag into the element's children
 */

import * as vscode from "vscode";

export function createRemoveRedundantRoleAction(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction {
  const action = new vscode.CodeAction(
    "Remove redundant role attribute",
    vscode.CodeActionKind.QuickFix,
  );
  action.diagnostics = [diagnostic];
  action.isPreferred = true;
  action.edit = new vscode.WorkspaceEdit();

  const startLine = diagnostic.range.start.line;

  // Matches the full role attribute in both HTML-style ("value") and JSX-style ({value}) syntax
  const rolePattern = /\s*role\s*=\s*(?:["'][^"']*["']|\{[^}]*\})/gi;

  for (let i = startLine; i < document.lineCount; i++) {
    const lineObj = document.lineAt(i);
    const lineText = lineObj.text;

    if (rolePattern.test(lineText)) {
      // Resets lastIndex after the test() call so the subsequent replace() starts from 0
      rolePattern.lastIndex = 0;

      let newLineText = lineText.replace(rolePattern, "");

      // Cleans up any whitespace that was left immediately before > or /> so the
      // opening tag remains well-formed after the attribute is removed
      newLineText = newLineText.replace(/\s+>/g, ">").replace(/\s+\/>/g, "/>");

      if (newLineText.trim() === "") {
        // Deletes the entire line (including its newline) when only whitespace remains
        const fullLineRange = new vscode.Range(i, 0, i + 1, 0);
        action.edit.delete(document.uri, fullLineRange);
      } else {
        action.edit.replace(document.uri, lineObj.range, newLineText);
      }

      break;
    }

    // Stops scanning when a standalone closing > or /> is encountered so we never
    // walk past the opening tag and into the element's children
    if (lineText.trim() === ">" || lineText.trim() === "/>") {
      break;
    }
  }

  return action;
}
