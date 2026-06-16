/**
 * Accessibility Fixer - Positive Tabindex
 *
 * Purpose:
 * Provides code actions to fix elements that have a tabIndex value greater than 0.
 * Positive tabIndex values override the browser's natural tab order, creating a
 * confusing and unpredictable keyboard navigation experience for users who rely on
 * sequential focus management.
 *
 * Fix strategy:
 * 1. Collects the full element text across single or multi-line diagnostic ranges
 * 2. Uses module-level regex constants to match both JSX ({value}) and HTML ("value")
 *    tabIndex syntax so replacements are consistent regardless of file type
 * 3. Offers three fix options:
 *    - Remove the tabIndex attribute entirely (recommended - restores natural tab order)
 *    - Change to tabIndex={0} (includes in natural tab order without overriding it)
 *    - Change to tabIndex={-1} (removes from tab order, useful for programmatic focus)
 */

import * as vscode from "vscode";

// Matches the full tabIndex attribute including its value, for complete removal
const TABINDEX_ANY = /\s*tabIndex\s*=\s*(?:\{[^}]*\}|["'][^"']*["'])/gi;
// Matches the tabIndex attribute and value for targeted replacement
const TABINDEX_REPLACE = /tabIndex\s*=\s*(?:\{[^}]*\}|["'][^"']*["'])/gi;

export function createTabindexAction(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];
  const startLine = diagnostic.range.start.line;
  const endLine = diagnostic.range.end.line;

  // Collects the full element text across multiple lines so the tabIndex attribute
  // is captured even when the opening tag is spread across several lines
  let fullText = "";
  for (let i = startLine; i <= endLine; i++) {
    fullText += document.lineAt(i).text;
    if (i < endLine) fullText += "\n";
  }

  const editRange = new vscode.Range(
    startLine,
    0,
    endLine,
    document.lineAt(endLine).text.length,
  );

  // Action 1 - Remove tabIndex attribute entirely (recommended)
  // Restores the element to the browser's natural sequential tab order
  const removeAction = new vscode.CodeAction(
    "Remove tabIndex attribute (recommended)",
    vscode.CodeActionKind.QuickFix,
  );
  removeAction.diagnostics = [diagnostic];
  removeAction.isPreferred = true;
  removeAction.edit = new vscode.WorkspaceEdit();

  // Uses TABINDEX_ANY (includes leading whitespace) to avoid leaving a stray space
  const removedText = fullText.replace(TABINDEX_ANY, "");
  removeAction.edit.replace(document.uri, editRange, removedText);
  actions.push(removeAction);

  // Action 2 - Change to tabIndex={0} (participates in natural tab order)
  // A fresh regex instance is used each time to reset lastIndex between replacements
  const changeToZeroAction = new vscode.CodeAction(
    "Change to tabIndex={0} (natural tab order)",
    vscode.CodeActionKind.QuickFix,
  );
  changeToZeroAction.diagnostics = [diagnostic];
  changeToZeroAction.edit = new vscode.WorkspaceEdit();

  const zeroText = fullText.replace(
    new RegExp(TABINDEX_REPLACE.source, "gi"),
    "tabIndex={0}",
  );
  changeToZeroAction.edit.replace(document.uri, editRange, zeroText);
  actions.push(changeToZeroAction);

  // Action 3 - Change to tabIndex={-1} (removed from tab order but focusable via script)
  // Useful for elements that should receive programmatic focus (e.g. modal dialogs,
  // skip link targets) but not be part of the sequential keyboard tab flow
  const changeToNegativeAction = new vscode.CodeAction(
    "Change to tabIndex={-1} (remove from tab order)",
    vscode.CodeActionKind.QuickFix,
  );
  changeToNegativeAction.diagnostics = [diagnostic];
  changeToNegativeAction.edit = new vscode.WorkspaceEdit();

  const negativeText = fullText.replace(
    new RegExp(TABINDEX_REPLACE.source, "gi"),
    "tabIndex={-1}",
  );
  changeToNegativeAction.edit.replace(document.uri, editRange, negativeText);
  actions.push(changeToNegativeAction);

  return actions;
}
