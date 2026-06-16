/**
 * Accessibility Fixer - Duplicate ID
 *
 * Purpose:
 * Provides a code action to fix elements that share an ID with another element in the
 * same document. Duplicate IDs break ARIA relationships (aria-labelledby, aria-describedby),
 * cause unpredictable behaviour with assistive technologies, and are invalid HTML.
 *
 * Fix strategy:
 * 1. Extracts the duplicate ID value from the flagged line
 * 2. Scans the full document text to build a set of all existing IDs
 * 3. Generates a new unique ID based on the original, avoiding any existing values
 * 4. Replaces the duplicate ID on the flagged line with the newly generated unique ID
 */

import * as vscode from "vscode";
import { generateUniqueId } from "../utils";

export function createUniqueIdAction(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction {
  const line = document.lineAt(diagnostic.range.start.line);
  const lineText = line.text;

  // Extracts the duplicate ID value from the flagged line so we know what to replace
  const idMatch = lineText.match(/id\s*=\s*["']([^"']+)["']/);
  if (!idMatch) {
    // Returns a disabled action if no ID can be extracted, surfacing the failure to the user
    const action = new vscode.CodeAction(
      "Could not find ID to fix",
      vscode.CodeActionKind.QuickFix,
    );
    action.diagnostics = [diagnostic];
    action.disabled = { reason: "Could not extract ID from this line" };
    return action;
  }

  const duplicateId = idMatch[1];

  // Scans the entire document to collect all existing IDs so the generated
  // replacement is guaranteed to be unique within this file
  const existingIds = new Set<string>();
  const fullText = document.getText();
  const idPattern = /id\s*=\s*["']([^"']+)["']/g;
  let match;

  while ((match = idPattern.exec(fullText)) !== null) {
    existingIds.add(match[1]);
  }

  // Derives a new unique ID from the original, appending a suffix until no conflict exists
  const newId = generateUniqueId(duplicateId, existingIds);

  // Action 1 - Replace the duplicate ID with the newly generated unique value
  const action = new vscode.CodeAction(
    `Change ID to "${newId}"`,
    vscode.CodeActionKind.QuickFix,
  );
  action.diagnostics = [diagnostic];
  action.isPreferred = true;
  action.edit = new vscode.WorkspaceEdit();

  const newLineText = lineText.replace(
    /id\s*=\s*["']([^"']+)["']/,
    `id="${newId}"`,
  );

  action.edit.replace(document.uri, line.range, newLineText);
  return action;
}
