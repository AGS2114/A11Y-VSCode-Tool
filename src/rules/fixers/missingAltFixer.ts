/**
 * Accessibility Fixer - Missing Alt Text
 *
 * Purpose:
 * Provides code actions to fix <img> elements that are missing a valid alt attribute,
 * or whose alt attribute is empty when a descriptive value is required. Images without
 * alt text are announced only as "image" by screen readers, giving users no information
 * about the content or purpose of the image.
 *
 * Fix strategy:
 * 1. Extracts the full image element text from the diagnostic range
 * 2. Infers a context-aware alt text suggestion from the image src, className, and
 *    surrounding content
 * 3. Detects whether the image is likely decorative based on common keywords in the
 *    inferred label or className, and adjusts which action is marked as preferred
 * 4. Offers four fix options:
 *    - Add/replace with the inferred context-aware alt text (preferred for content images)
 *    - Add alt="" (preferred for decorative images that should be hidden from screen readers)
 *    - Add aria-label as an alternative to alt
 *    - Add aria-hidden="true" to hide the image from screen readers entirely
 */

import * as vscode from "vscode";
import {
  guessAltTextFromImage,
  findAttributeInsertPosition,
  extractDiagnosticText,
  hasExistingAlt,
  replaceAltValue,
} from "../utils";

export function createAltTextActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  // Extracts the full image element text so attribute insertion positions and
  // existing attribute values can be determined accurately
  const fullImgText = extractDiagnosticText(document, diagnostic);

  const imgRange = new vscode.Range(
    diagnostic.range.start.line,
    diagnostic.range.start.character,
    diagnostic.range.end.line,
    diagnostic.range.end.character,
  );

  // Infers a label from the image src path, falling back to a generic placeholder
  const srcMatch = fullImgText.match(/src\s*=\s*["']([^"']+)["']/i);
  let altGuess = "Image description";

  if (srcMatch) {
    const src = srcMatch[1];
    altGuess = guessAltTextFromImage(fullImgText, src);
  }

  // Detects likely decorative images from keyword patterns so the empty alt
  // action can be marked as preferred rather than the descriptive one
  const genericKeywords =
    /\b(icon|logo|background|banner|thumbnail|decorative|stock)\b/i;
  const looksDecorativeFromGuess = genericKeywords.test(altGuess);
  const looksDecorativeFromClassName =
    /\b(icon|bg-|background|decorative|spacer)\b/i.test(fullImgText);
  const isLikelyDecorative =
    looksDecorativeFromGuess || looksDecorativeFromClassName;

  const existingAlt = hasExistingAlt(fullImgText);
  const insertPos = findAttributeInsertPosition(fullImgText);

  // Either replaces the existing (empty or whitespace-only) alt value, or inserts
  // a new alt attribute at the correct position within the opening tag
  function buildImgWithAlt(value: string): string {
    if (existingAlt) {
      return replaceAltValue(fullImgText, value);
    }
    return (
      fullImgText.slice(0, insertPos) +
      ` alt="${value}"` +
      fullImgText.slice(insertPos)
    );
  }

  // Strips any existing bad alt first so we never end up with both alt and an
  // aria attribute on the same element, then inserts the aria attribute
  function buildImgWithAriaAttr(attr: string, value: string): string {
    if (existingAlt) {
      const withoutAlt = fullImgText.replace(
        /\s*\balt\s*=\s*(?:["'][^"']*["']|\{[^}]*\})/i,
        "",
      );
      const pos = findAttributeInsertPosition(withoutAlt);
      return (
        withoutAlt.slice(0, pos) + ` ${attr}="${value}"` + withoutAlt.slice(pos)
      );
    }
    return (
      fullImgText.slice(0, insertPos) +
      ` ${attr}="${value}"` +
      fullImgText.slice(insertPos)
    );
  }

  // Action 1 - Add/replace with context-aware alt text (preferred for content images)
  const smartAltAction = new vscode.CodeAction(
    `${existingAlt ? "Replace" : "Add"} alt="${altGuess}"`,
    vscode.CodeActionKind.QuickFix,
  );
  smartAltAction.diagnostics = [diagnostic];
  smartAltAction.isPreferred = !isLikelyDecorative;
  smartAltAction.edit = new vscode.WorkspaceEdit();
  smartAltAction.edit.replace(
    document.uri,
    imgRange,
    buildImgWithAlt(altGuess),
  );
  actions.push(smartAltAction);

  // Action 2 - Add alt="" to mark the image as decorative and hide it from screen readers
  const decorativeAction = new vscode.CodeAction(
    'Add alt="" (decorative image)',
    vscode.CodeActionKind.QuickFix,
  );
  decorativeAction.diagnostics = [diagnostic];
  decorativeAction.isPreferred = isLikelyDecorative;
  decorativeAction.edit = new vscode.WorkspaceEdit();
  decorativeAction.edit.replace(document.uri, imgRange, buildImgWithAlt(""));
  actions.push(decorativeAction);

  // Action 3 - Add aria-label as an alternative accessible name to the alt attribute
  const ariaLabelAction = new vscode.CodeAction(
    `${existingAlt ? "Replace bad alt with" : "Add"} aria-label="${altGuess}"`,
    vscode.CodeActionKind.QuickFix,
  );
  ariaLabelAction.diagnostics = [diagnostic];
  ariaLabelAction.edit = new vscode.WorkspaceEdit();
  ariaLabelAction.edit.replace(
    document.uri,
    imgRange,
    buildImgWithAriaAttr("aria-label", altGuess),
  );
  actions.push(ariaLabelAction);

  // Action 4 - Add aria-hidden="true" to remove the image from the accessibility tree entirely
  const ariaHiddenAction = new vscode.CodeAction(
    'Add aria-hidden="true" (hide from screen readers)',
    vscode.CodeActionKind.QuickFix,
  );
  ariaHiddenAction.diagnostics = [diagnostic];
  ariaHiddenAction.edit = new vscode.WorkspaceEdit();
  ariaHiddenAction.edit.replace(
    document.uri,
    imgRange,
    buildImgWithAriaAttr("aria-hidden", "true"),
  );
  actions.push(ariaHiddenAction);

  return actions;
}
