/**
 * Accessibility Fixer - Missing Page Title
 *
 * Purpose:
 * Provides code actions to fix <head> elements that are missing a <title> tag.
 * The page title is the first thing announced by screen readers when a page loads,
 * and is used by browser tabs and bookmarks to identify the page. Its absence is a
 * WCAG 2 Level A failure.
 *
 * Fix strategy:
 * 1. Derives a suggested title from the file name by converting it from PascalCase
 *    or kebab-case to a human-readable string (e.g. "AboutUs" → "About Us")
 * 2. Detects whether the flagged line contains the <head> opening tag so the title
 *    element is inserted on the next line (inside the <head>) rather than before it
 * 3. Offers three fix options:
 *    - Add <title> with the file-name-derived suggested title
 *    - Add <title> with a generic "Untitled Page" placeholder
 *    - Add <title> with a TODO reminder for manual completion
 */

import * as vscode from "vscode";

export function createPageTitleActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const line = document.lineAt(diagnostic.range.start.line);
  const lineText = line.text;

  // Derives a human-readable title from the file name by expanding PascalCase,
  // kebab-case, and snake_case into space-separated capitalised words
  const fileName = document.fileName.split("/").pop()?.split(".")[0] || "Page";
  const suggestedTitle = fileName
    .replace(/([A-Z])/g, " $1")
    .replace(/[-_]/g, " ")
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  // Action 1 - Add <title> with the file-name-derived suggested title
  const addTitleAction = new vscode.CodeAction(
    `Add <title>${suggestedTitle}</title>`,
    vscode.CodeActionKind.QuickFix,
  );
  addTitleAction.diagnostics = [diagnostic];
  addTitleAction.isPreferred = true;
  addTitleAction.edit = new vscode.WorkspaceEdit();

  const indent = lineText.match(/^\s*/)?.[0] || "";
  const titleElement = `${indent}  <title>${suggestedTitle}</title>\n`;

  // Inserts inside the <head> tag when the flagged line is the <head> opening,
  // otherwise inserts before the flagged line so the title ends up in scope
  if (lineText.includes("<head")) {
    addTitleAction.edit.insert(
      document.uri,
      new vscode.Position(diagnostic.range.start.line + 1, 0),
      titleElement,
    );
  } else {
    addTitleAction.edit.insert(
      document.uri,
      new vscode.Position(diagnostic.range.start.line, 0),
      titleElement,
    );
  }

  actions.push(addTitleAction);

  // Action 2 - Add <title> with a generic "Untitled Page" placeholder
  const addGenericAction = new vscode.CodeAction(
    "Add <title>Untitled Page</title>",
    vscode.CodeActionKind.QuickFix,
  );
  addGenericAction.diagnostics = [diagnostic];
  addGenericAction.edit = new vscode.WorkspaceEdit();

  const genericTitle = `${indent}  <title>Untitled Page</title>\n`;

  if (lineText.includes("<head")) {
    addGenericAction.edit.insert(
      document.uri,
      new vscode.Position(diagnostic.range.start.line + 1, 0),
      genericTitle,
    );
  } else {
    addGenericAction.edit.insert(
      document.uri,
      new vscode.Position(diagnostic.range.start.line, 0),
      genericTitle,
    );
  }

  actions.push(addGenericAction);

  // Action 3 - Add <title> with a TODO placeholder for manual completion
  const addPlaceholderAction = new vscode.CodeAction(
    "Add <title>TODO: Add page title</title>",
    vscode.CodeActionKind.QuickFix,
  );
  addPlaceholderAction.diagnostics = [diagnostic];
  addPlaceholderAction.edit = new vscode.WorkspaceEdit();

  const placeholderTitle = `${indent}  <title>TODO: Add page title</title>\n`;

  if (lineText.includes("<head")) {
    addPlaceholderAction.edit.insert(
      document.uri,
      new vscode.Position(diagnostic.range.start.line + 1, 0),
      placeholderTitle,
    );
  } else {
    addPlaceholderAction.edit.insert(
      document.uri,
      new vscode.Position(diagnostic.range.start.line, 0),
      placeholderTitle,
    );
  }

  actions.push(addPlaceholderAction);

  return actions;
}
