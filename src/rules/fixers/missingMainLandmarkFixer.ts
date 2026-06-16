/**
 * Accessibility Fixer - Missing Main Landmark
 *
 * Purpose:
 * Provides code actions to fix documents that lack a primary main landmark. Without a
 * <main> element or role="main", screen reader users cannot use landmark navigation to
 * jump directly to the primary content of the page, forcing them to tab through every
 * header and navigation element on every page load.
 *
 * Fix strategy:
 * 1. Searches the document from the diagnostic line for the component's return statement
 * 2. Locates the first JSX opening tag after the return statement as the outermost element
 * 3. Uses the shared findJsxEnd utility to locate where the outermost JSX element ends,
 *    correctly handling nested elements, comments, and self-closing tags
 * 4. Offers two fix options:
 *    - Wrap the outermost JSX element with a <main> tag
 *    - Add role="main" to the outermost element if it is a <div> or <section>
 */

import * as vscode from "vscode";
import { findAttributeInsertPosition, findJsxEnd } from "../utils";

export function createMissingMainLandmarkActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];
  const diagnosticLine = diagnostic.range.start.line;

  // Searches the whole document from the diagnostic line so the return statement
  // is never missed regardless of how far below the diagnostic it appears
  let returnLine = -1;
  for (let i = diagnosticLine; i < document.lineCount; i++) {
    const text = document.lineAt(i).text;
    if (/\breturn\b/.test(text)) {
      returnLine = i;
      break;
    }
  }

  if (returnLine === -1) return actions;

  // Locates the first JSX opening tag after the return statement using a generous
  // 50-line window to handle components with long preambles between return( and the tag
  let jsxStartLine = -1;
  let jsxStartCol = 0;
  for (
    let i = returnLine;
    i < Math.min(document.lineCount, returnLine + 50);
    i++
  ) {
    const text = document.lineAt(i).text;
    const tagMatch = text.match(/<[A-Za-z]/);
    if (tagMatch && tagMatch.index !== undefined) {
      jsxStartLine = i;
      jsxStartCol = tagMatch.index;
      break;
    }
  }

  if (jsxStartLine === -1) return actions;

  const jsxIndent = document.lineAt(jsxStartLine).text.match(/^\s*/)?.[0] ?? "";

  // Uses the shared robust scanner to find where the outermost JSX element ends,
  // correctly handling comments, JSX expressions, and self-closing tags
  const jsxEnd = findJsxEnd(document, jsxStartLine, jsxStartCol);

  if (!jsxEnd) return actions;

  const { line: jsxEndLine, col: jsxEndCol } = jsxEnd;

  // Action 1 - Wrap the outermost JSX element with a <main> tag
  const wrapMainAction = new vscode.CodeAction(
    "Wrap content with <main> tag",
    vscode.CodeActionKind.QuickFix,
  );
  wrapMainAction.diagnostics = [diagnostic];
  wrapMainAction.isPreferred = true;
  wrapMainAction.edit = new vscode.WorkspaceEdit();

  // Inserts the opening <main> before the outermost element and the closing </main>
  // after it, adding indentation to keep the inner content visually nested
  wrapMainAction.edit.insert(
    document.uri,
    new vscode.Position(jsxStartLine, jsxStartCol),
    `<main>\n${jsxIndent}  `,
  );

  wrapMainAction.edit.insert(
    document.uri,
    new vscode.Position(jsxEndLine, jsxEndCol + 1),
    `\n${jsxIndent}</main>`,
  );

  actions.push(wrapMainAction);

  // Action 2 - Add role="main" to the outermost element if it is a <div> or <section>
  // Only offered for these two elements since adding role="main" to semantic elements
  // like <header> or <nav> would be incorrect
  const jsxStartLineText = document.lineAt(jsxStartLine).text;
  const outerTagMatch = jsxStartLineText
    .slice(jsxStartCol)
    .match(/^<(div|section)\b/i);

  if (outerTagMatch) {
    const tagName = outerTagMatch[1];
    const roleAction = new vscode.CodeAction(
      `Add role="main" to <${tagName}>`,
      vscode.CodeActionKind.QuickFix,
    );
    roleAction.diagnostics = [diagnostic];
    roleAction.edit = new vscode.WorkspaceEdit();

    // Calculates the absolute column position for insertion within the full line
    const tagSlice = jsxStartLineText.slice(jsxStartCol);
    const attrInsertOffset = findAttributeInsertPosition(tagSlice);
    const absoluteInsertCol = jsxStartCol + attrInsertOffset;

    roleAction.edit.insert(
      document.uri,
      new vscode.Position(jsxStartLine, absoluteInsertCol),
      ` role="main"`,
    );

    actions.push(roleAction);
  }

  return actions;
}
