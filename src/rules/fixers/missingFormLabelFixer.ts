/**
 * Accessibility Fixer - Missing Form Label
 *
 * Purpose:
 * Provides code actions to fix form input elements (<input>, <select>, <textarea>)
 * that are not associated with an accessible label. Unlabelled inputs are announced
 * by screen readers without any description, making it impossible for users to know
 * what information the field expects.
 *
 * Fix strategy:
 * 1. Collects the full element text across single or multi-line diagnostic ranges
 * 2. Derives a human-readable label from the element's name, id, or placeholder attributes,
 *    falling back to a generic label based on the element type
 * 3. Builds a synthetic ID for use in label associations when the element has none
 * 4. Offers three fix options:
 *    - Add aria-label directly on the element (quickest, no DOM changes)
 *    - Add a <label> element with htmlFor/for pointing to the input's id
 *    - Add aria-labelledby with a companion <span> label element
 */

import * as vscode from "vscode";
import { findAttributeInsertPosition } from "../utils";

export function createFormLabelActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const startLine = diagnostic.range.start.line;
  const endLine = diagnostic.range.end.line;

  // Collects the full element text, handling both single-line and multi-line elements
  let fullElementText = "";
  for (let i = startLine; i <= endLine; i++) {
    const lineText = document.lineAt(i).text;
    if (i === startLine && i === endLine) {
      fullElementText = lineText.substring(
        diagnostic.range.start.character,
        diagnostic.range.end.character,
      );
    } else if (i === startLine) {
      fullElementText +=
        lineText.substring(diagnostic.range.start.character) + "\n";
    } else if (i === endLine) {
      fullElementText += lineText.substring(0, diagnostic.range.end.character);
    } else {
      fullElementText += lineText + "\n";
    }
  }

  const elementRange = new vscode.Range(
    startLine,
    diagnostic.range.start.character,
    endLine,
    diagnostic.range.end.character,
  );

  const idMatch = fullElementText.match(/id\s*=\s*["']([^"']+)["']/);
  const nameMatch = fullElementText.match(/name\s*=\s*["']([^"']+)["']/);
  const placeholderMatch = fullElementText.match(
    /placeholder\s*=\s*["']([^"']+)["']/,
  );
  const elementTypeMatch = fullElementText.match(/^<(\w+)/);
  const elementId = idMatch ? idMatch[1] : null;
  const elementName = nameMatch ? nameMatch[1] : null;

  // Derives a human-readable label from the element's attributes in priority order:
  // name > id > placeholder > element type fallback
  let labelText = "Input field";
  if (elementName) {
    labelText = elementName
      .replace(/([A-Z])/g, " $1")
      .replace(/[-_]/g, " ")
      .trim()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  } else if (elementId) {
    labelText = elementId
      .replace(/([A-Z])/g, " $1")
      .replace(/[-_]/g, " ")
      .trim()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  } else if (placeholderMatch) {
    labelText = placeholderMatch[1];
  } else if (elementTypeMatch) {
    const tag = elementTypeMatch[1].toLowerCase();
    labelText = tag === "select" ? "Select an option" : "Input field";
  }

  // Builds a synthetic ID for label association when the element has no existing id,
  // derived from name, placeholder, element type, or line number as a last resort
  const syntheticId =
    elementId ||
    (elementName
      ? elementName.toLowerCase().replace(/\s+/g, "-")
      : placeholderMatch
        ? placeholderMatch[1]
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
        : elementTypeMatch
          ? `${elementTypeMatch[1].toLowerCase()}-${startLine + 1}`
          : `field-${startLine + 1}`);

  const needsIdInjected = !elementId;

  // Uses htmlFor in React/JSX files and for in plain HTML
  const isReactFile =
    document.fileName.endsWith(".tsx") || document.fileName.endsWith(".jsx");
  const labelAttr = isReactFile ? "htmlFor" : "for";

  const openingTagEnd = findAttributeInsertPosition(fullElementText);
  const insertPos = openingTagEnd;

  // Action 1 - Add aria-label directly on the element (no DOM structure changes needed)
  const ariaLabelAction = new vscode.CodeAction(
    `Add aria-label="${labelText}"`,
    vscode.CodeActionKind.QuickFix,
  );
  ariaLabelAction.diagnostics = [diagnostic];
  ariaLabelAction.isPreferred = true;
  ariaLabelAction.edit = new vscode.WorkspaceEdit();

  const newTextAriaLabel =
    fullElementText.slice(0, insertPos) +
    ` aria-label="${labelText}"` +
    fullElementText.slice(insertPos);

  ariaLabelAction.edit.replace(document.uri, elementRange, newTextAriaLabel);
  actions.push(ariaLabelAction);

  // Action 2 - Add a <label> element with htmlFor/for pointing to the input's id
  // Injects an id attribute into the element if it does not already have one
  {
    const wrapLabelAction = new vscode.CodeAction(
      `Add <label ${labelAttr}="${syntheticId}">`,
      vscode.CodeActionKind.QuickFix,
    );
    wrapLabelAction.diagnostics = [diagnostic];
    wrapLabelAction.edit = new vscode.WorkspaceEdit();

    const startLineText = document.lineAt(startLine).text;
    const indent = startLineText.match(/^\s*/)?.[0] || "";

    const elementWithId = needsIdInjected
      ? fullElementText.slice(0, insertPos) +
        ` id="${syntheticId}"` +
        fullElementText.slice(insertPos)
      : fullElementText;

    const newTextWrapped =
      `<label ${labelAttr}="${syntheticId}">${labelText}</label>\n${indent}` +
      elementWithId;

    wrapLabelAction.edit.replace(document.uri, elementRange, newTextWrapped);
    actions.push(wrapLabelAction);
  }

  // Action 3 - Add aria-labelledby with a companion <span> label element
  // Provides a visible label element that is explicitly associated via ID reference
  {
    const ariaLabelledbyAction = new vscode.CodeAction(
      `Add aria-labelledby with label element`,
      vscode.CodeActionKind.QuickFix,
    );
    ariaLabelledbyAction.diagnostics = [diagnostic];
    ariaLabelledbyAction.edit = new vscode.WorkspaceEdit();

    const labelId = `${syntheticId}-label`;
    const startLineText = document.lineAt(startLine).text;
    const indent = startLineText.match(/^\s*/)?.[0] || "";

    const elementWithLabelledby = needsIdInjected
      ? fullElementText.slice(0, insertPos) +
        ` id="${syntheticId}" aria-labelledby="${labelId}"` +
        fullElementText.slice(insertPos)
      : fullElementText.slice(0, insertPos) +
        ` aria-labelledby="${labelId}"` +
        fullElementText.slice(insertPos);

    const newTextLabelledby =
      `<span id="${labelId}">${labelText}</span>\n${indent}` +
      elementWithLabelledby;

    ariaLabelledbyAction.edit.replace(
      document.uri,
      elementRange,
      newTextLabelledby,
    );
    actions.push(ariaLabelledbyAction);
  }

  return actions;
}
