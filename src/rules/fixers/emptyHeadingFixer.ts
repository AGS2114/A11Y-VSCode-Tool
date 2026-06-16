/**
 * Accessibility Fixer - Empty Heading
 *
 * Purpose:
 * Provides code actions to fix heading elements (<h1>–<h6>) that contain no accessible
 * text. Empty headings are announced by screen readers as "heading, level N" with no
 * further context, disorienting users who rely on headings to navigate page structure.
 *
 * Fix strategy:
 * 1. Collects the full heading element text across single or multi-line diagnostic ranges
 * 2. Extracts the heading level (1–6) to select an appropriate placeholder label
 * 3. Offers three fix options:
 *    - Add placeholder visible text between the opening and closing tags
 *    - Add aria-label with a placeholder (for intentionally icon-only headings)
 *    - Remove the empty heading entirely
 */

import * as vscode from "vscode";
import { findAttributeInsertPosition, tagNameEndIndex } from "../utils";

// Maps heading levels to contextually appropriate placeholder text
const HEADING_PLACEHOLDERS: Readonly<Record<string, string>> = {
  "1": "Main Heading",
  "2": "Section Heading",
  "3": "Subsection Heading",
  "4": "Minor Heading",
  "5": "Sub-heading",
  "6": "Detail Heading",
};

export function createEmptyHeadingAction(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const startLine = diagnostic.range.start.line;
  const endLine = diagnostic.range.end.line;

  // Collects the full heading text, handling both single-line and multi-line elements
  let fullHeadingText = "";
  for (let i = startLine; i <= endLine; i++) {
    const line = document.lineAt(i);
    if (i === startLine && i === endLine) {
      fullHeadingText = line.text.substring(
        diagnostic.range.start.character,
        diagnostic.range.end.character,
      );
    } else if (i === startLine) {
      fullHeadingText += line.text.substring(diagnostic.range.start.character);
      fullHeadingText += "\n";
    } else if (i === endLine) {
      fullHeadingText += line.text.substring(0, diagnostic.range.end.character);
    } else {
      fullHeadingText += line.text;
      fullHeadingText += "\n";
    }
  }

  const headingRange = new vscode.Range(
    startLine,
    diagnostic.range.start.character,
    endLine,
    diagnostic.range.end.character,
  );

  // Extracts the heading level so we can select an appropriate placeholder label
  // and use the correct closing tag when building replacements
  const headingMatch = fullHeadingText.match(/<h([1-6])\b/i);
  if (!headingMatch) {
    return actions;
  }
  const level = headingMatch[1];
  const placeholder = HEADING_PLACEHOLDERS[level];
  const insertPos = findAttributeInsertPosition(fullHeadingText);

  // Action 1 - Add placeholder text between the opening and closing tags
  const addTextAction = new vscode.CodeAction(
    `Add text: "${placeholder}"`,
    vscode.CodeActionKind.QuickFix,
  );
  addTextAction.diagnostics = [diagnostic];
  addTextAction.isPreferred = true;
  addTextAction.edit = new vscode.WorkspaceEdit();

  const newText =
    fullHeadingText.slice(0, insertPos + 1) +
    placeholder +
    fullHeadingText.slice(insertPos + 1);

  addTextAction.edit.replace(document.uri, headingRange, newText);
  actions.push(addTextAction);

  // Action 2 - Add aria-label with placeholder text, for cases where the heading is
  // intentionally left visually empty (e.g. icon-only headings)
  const addAriaLabelAction = new vscode.CodeAction(
    `Add aria-label="${placeholder}" (icon-only heading)`,
    vscode.CodeActionKind.QuickFix,
  );
  addAriaLabelAction.diagnostics = [diagnostic];
  addAriaLabelAction.edit = new vscode.WorkspaceEdit();

  // Inserts the aria-label immediately after the tag name, before any existing attributes
  const ariaInsertPos = tagNameEndIndex(fullHeadingText);
  const newTextAria =
    fullHeadingText.slice(0, ariaInsertPos) +
    ` aria-label="${placeholder}"` +
    fullHeadingText.slice(ariaInsertPos);

  addAriaLabelAction.edit.replace(document.uri, headingRange, newTextAria);
  actions.push(addAriaLabelAction);

  // Action 3 - Remove the empty heading entirely if it is truly redundant
  const removeHeadingAction = new vscode.CodeAction(
    `Remove empty <h${level}> (delete element)`,
    vscode.CodeActionKind.QuickFix,
  );
  removeHeadingAction.diagnostics = [diagnostic];
  removeHeadingAction.edit = new vscode.WorkspaceEdit();

  removeHeadingAction.edit.delete(document.uri, headingRange);
  actions.push(removeHeadingAction);

  return actions;
}
