/**
 * Accessibility Fixer - Multiple Main Landmarks
 *
 * Purpose:
 * Provides code actions to fix documents that contain more than one main landmark.
 * A page must have exactly one <main> element or one element with role="main".
 * Multiple main landmarks confuse screen reader landmark navigation, which presents
 * the main landmark as a single unique destination to jump to.
 *
 * Fix strategy:
 * 1. Scans the diagnostic range to detect whether the violation involves a <main>
 *    element, a role="main" attribute, or both
 * 2. Builds a shared line-by-line transform helper so each action applies its
 *    replacement across every affected line in a single WorkspaceEdit
 * 3. Offers up to three fix options depending on what was found in the range:
 *    - Convert <main> to <div> (removes the semantic landmark, recommended)
 *    - Remove the role="main" attribute
 *    - Convert <main> to <section> (preserves a sectioning element without main semantics)
 */

import * as vscode from "vscode";

export function createMultipleMainLandmarksActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const startLine = diagnostic.range.start.line;
  const endLine = diagnostic.range.end.line;

  // Scans the range to detect which type(s) of main landmark are present so only
  // the relevant fix actions are offered to the user
  let hasMainTag = false;
  let hasRoleMain = false;

  for (let i = startLine; i <= endLine; i++) {
    const lineText = document.lineAt(i).text;
    if (/<main\b/i.test(lineText) || /<\/main>/i.test(lineText)) {
      hasMainTag = true;
    }
    if (/role\s*=\s*["']main["']/i.test(lineText)) {
      hasRoleMain = true;
    }
  }

  // Builds a WorkspaceEdit that applies a transform function to every line in the
  // diagnostic range, only writing lines that actually changed
  const makeLineByLineAction = (
    label: string,
    transform: (line: string) => string,
    isPreferred = false,
  ): vscode.CodeAction => {
    const action = new vscode.CodeAction(label, vscode.CodeActionKind.QuickFix);
    action.diagnostics = [diagnostic];
    action.isPreferred = isPreferred;
    action.edit = new vscode.WorkspaceEdit();

    for (let i = startLine; i <= endLine; i++) {
      const lineText = document.lineAt(i).text;
      const newText = transform(lineText);
      if (newText !== lineText) {
        action.edit.replace(
          document.uri,
          new vscode.Range(i, 0, i, lineText.length),
          newText,
        );
      }
    }

    return action;
  };

  // Action 1 - Convert <main> to <div> (recommended - removes the landmark entirely)
  if (hasMainTag) {
    actions.push(
      makeLineByLineAction(
        "Convert <main> to <div>",
        (line) =>
          line.replace(/<main\b/i, "<div").replace(/<\/main>/i, "</div>"),
        true,
      ),
    );
  }

  // Action 2 - Remove the role="main" attribute (cleans up excess landmark without
  // changing the element type)
  if (hasRoleMain) {
    actions.push(
      makeLineByLineAction('Remove role="main"', (line) =>
        line
          .replace(/\s*role\s*=\s*["']main["']/gi, "")
          .replace(/\s{2,}>/g, ">"),
      ),
    );
  }

  // Action 3 - Convert <main> to <section> (preserves a sectioning context without
  // the unique-per-page main landmark semantics)
  if (hasMainTag) {
    actions.push(
      makeLineByLineAction("Convert <main> to <section>", (line) =>
        line.replace(/<main\b/i, "<section").replace(/<\/main>/i, "</section>"),
      ),
    );
  }

  return actions;
}
