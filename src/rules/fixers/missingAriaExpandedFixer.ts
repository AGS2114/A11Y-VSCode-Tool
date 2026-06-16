/**
 * Accessibility Fixer - Missing aria-expanded
 *
 * Purpose:
 * Provides code actions to fix interactive elements (buttons, disclosure widgets,
 * accordions, dropdowns) that toggle visibility of other content but are missing
 * the aria-expanded attribute. Without aria-expanded, screen reader users cannot
 * determine whether the associated content is currently open or closed.
 *
 * Fix strategy:
 * 1. Locates the attribute insertion point on the flagged line
 * 2. Offers three fix options:
 *    - Add aria-expanded="false" (for elements that start in a collapsed state)
 *    - Add aria-expanded="true" (for elements that start in an expanded state)
 *    - Add aria-expanded={isExpanded} with a useState TODO (React files only),
 *      for elements whose expanded state is controlled dynamically
 */

import * as vscode from "vscode";
import {
  findAttributeInsertPosition,
  findMultiLineTagInsertPosition,
} from "../utils";

export function createAriaExpandedActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const line = document.lineAt(diagnostic.range.start.line);
  const lineText = line.text;

  // Finds the position within the opening tag where the new attribute should be inserted
  const insertPos = findAttributeInsertPosition(lineText);

  // Action 1 - Add aria-expanded="false" for elements that start in a collapsed state
  const addCollapsedAction = new vscode.CodeAction(
    'Add aria-expanded="false" (collapsed)',
    vscode.CodeActionKind.QuickFix,
  );
  addCollapsedAction.diagnostics = [diagnostic];
  addCollapsedAction.isPreferred = true;
  addCollapsedAction.edit = new vscode.WorkspaceEdit();

  const newTextCollapsed =
    lineText.slice(0, insertPos) +
    ' aria-expanded="false"' +
    lineText.slice(insertPos);

  addCollapsedAction.edit.replace(document.uri, line.range, newTextCollapsed);
  actions.push(addCollapsedAction);

  // Action 2 - Add aria-expanded="true" for elements that start in an expanded state
  const addExpandedAction = new vscode.CodeAction(
    'Add aria-expanded="true" (expanded)',
    vscode.CodeActionKind.QuickFix,
  );
  addExpandedAction.diagnostics = [diagnostic];
  addExpandedAction.edit = new vscode.WorkspaceEdit();

  const newTextExpanded =
    lineText.slice(0, insertPos) +
    ' aria-expanded="true"' +
    lineText.slice(insertPos);

  addExpandedAction.edit.replace(document.uri, line.range, newTextExpanded);
  actions.push(addExpandedAction);

  // Action 3 - Add aria-expanded={isExpanded} with a TODO reminder (React files only)
  // Uses findMultiLineTagInsertPosition to handle tags that span multiple lines,
  // ensuring the attribute is inserted at the correct position even in multi-line JSX
  const isReactFile =
    document.fileName.endsWith(".tsx") || document.fileName.endsWith(".jsx");

  if (isReactFile) {
    const addDynamicAction = new vscode.CodeAction(
      "Add aria-expanded={isExpanded} (React state - see TODO)",
      vscode.CodeActionKind.QuickFix,
    );
    addDynamicAction.diagnostics = [diagnostic];
    addDynamicAction.edit = new vscode.WorkspaceEdit();

    const insertTarget = findMultiLineTagInsertPosition(
      document,
      diagnostic.range.start.line,
    );

    addDynamicAction.edit.insert(
      document.uri,
      insertTarget,
      " aria-expanded={isExpanded}",
    );

    // Inserts a TODO comment above the element reminding the developer to wire
    // up a useState hook to drive the aria-expanded value dynamically
    const indentMatch = lineText.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1] : "";
    const todo =
      `${indent}// TODO (a11y): add \`const [isExpanded, setIsExpanded] = useState(false);\`` +
      ` at the top of this component\n`;

    addDynamicAction.edit.insert(
      document.uri,
      new vscode.Position(diagnostic.range.start.line, 0),
      todo,
    );

    actions.push(addDynamicAction);
  }

  return actions;
}
