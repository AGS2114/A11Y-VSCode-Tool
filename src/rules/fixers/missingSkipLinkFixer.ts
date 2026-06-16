/**
 * Accessibility Fixer - Missing Skip Link
 *
 * Purpose:
 * Provides code actions to insert a skip navigation link at the top of the page.
 * Skip links allow keyboard users to bypass repeated navigation blocks (header, nav)
 * and jump directly to the main content region. Without one, keyboard users must
 * tab through every navigation item on every page load before reaching the content.
 *
 * Fix strategy:
 * 1. Reads the indentation of the flagged line to keep the inserted element aligned
 * 2. Detects whether the file is React/JSX to use the correct style attribute syntax
 * 3. Offers three fix options for inserting a skip link before the flagged line:
 *    - Plain className skip link (relies on an external CSS class for styling)
 *    - Visually hidden skip link using Tailwind sr-only / focus:not-sr-only utilities
 *    - Inline-styled skip link positioned off-screen via position: absolute
 */

import * as vscode from "vscode";

export function createSkipLinkActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const line = document.lineAt(diagnostic.range.start.line);
  const indent = line.text.match(/^\s*/)?.[0] || "";

  const isReactFile =
    document.fileName.endsWith(".tsx") || document.fileName.endsWith(".jsx");

  // Action 1 - Insert a plain skip link before the flagged line
  // Relies on a .skip-link CSS class in the project's stylesheet to handle visibility
  const addSkipLinkAction = new vscode.CodeAction(
    "Add skip link to main content",
    vscode.CodeActionKind.QuickFix,
  );
  addSkipLinkAction.diagnostics = [diagnostic];
  addSkipLinkAction.isPreferred = true;
  addSkipLinkAction.edit = new vscode.WorkspaceEdit();

  const skipLinkHTML = `${indent}<a href="#main-content" className="skip-link">Skip to main content</a>\n`;

  addSkipLinkAction.edit.insert(
    document.uri,
    new vscode.Position(diagnostic.range.start.line, 0),
    skipLinkHTML,
  );
  actions.push(addSkipLinkAction);

  // Action 2 - Insert a visually-hidden skip link using Tailwind sr-only utilities
  // sr-only hides the element visually while focus:not-sr-only reveals it when focused
  const addSkipLinkStyledAction = new vscode.CodeAction(
    "Add visually-hidden skip link (with CSS class)",
    vscode.CodeActionKind.QuickFix,
  );
  addSkipLinkStyledAction.diagnostics = [diagnostic];
  addSkipLinkStyledAction.edit = new vscode.WorkspaceEdit();

  const skipLinkStyledHTML = `${indent}<a href="#main-content" className="sr-only focus:not-sr-only">Skip to main content</a>\n`;

  addSkipLinkStyledAction.edit.insert(
    document.uri,
    new vscode.Position(diagnostic.range.start.line, 0),
    skipLinkStyledHTML,
  );
  actions.push(addSkipLinkStyledAction);

  // Action 3 - Insert a skip link with inline off-screen positioning
  // Uses JSX style object syntax for React files and a plain CSS string for HTML files
  const addSkipLinkInlineAction = new vscode.CodeAction(
    "Add skip link with inline styles (position: absolute)",
    vscode.CodeActionKind.QuickFix,
  );
  addSkipLinkInlineAction.diagnostics = [diagnostic];
  addSkipLinkInlineAction.edit = new vscode.WorkspaceEdit();

  const skipLinkInlineHTML = isReactFile
    ? `${indent}<a href="#main-content" style={{ position: 'absolute', left: '-9999px' }}>Skip to main content</a>\n`
    : `${indent}<a href="#main-content" style="position: absolute; left: -9999px;">Skip to main content</a>\n`;

  addSkipLinkInlineAction.edit.insert(
    document.uri,
    new vscode.Position(diagnostic.range.start.line, 0),
    skipLinkInlineHTML,
  );
  actions.push(addSkipLinkInlineAction);

  return actions;
}
