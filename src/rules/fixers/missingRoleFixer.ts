/**
 * Accessibility Fixer - Missing Role
 *
 * Purpose:
 * Provides code actions to fix interactive elements (typically <div> or <span>) that
 * respond to user events but have no ARIA role. Without a role, screen readers announce
 * these elements as generic containers with no implied interactivity, making them
 * invisible to keyboard and assistive technology users.
 *
 * Fix strategy:
 * 1. Collects the full opening tag across multiple lines using extractFullOpeningTag,
 *    tracking JSX brace depth so a > inside a JSX expression does not terminate early
 * 2. Inspects the full opening tag for event handlers to derive the most appropriate
 *    suggested role (e.g. onClick → "button", href → "link")
 * 3. Offers up to four fix options depending on the suggested role and file type:
 *    - Add the suggested role attribute
 *    - Add role + tabIndex for keyboard focusability (button and link roles only)
 *    - Add role + tabIndex + onKeyDown handler for full keyboard activation (React only)
 *    - Convert the element to a native <button> (when the suggested role is "button"
 *      and the element is a <div> or <span>), handling multi-line elements correctly
 */

import * as vscode from "vscode";
import {
  extractEventHandlers,
  suggestRoleFromHandlers,
  findAttributeInsertPosition,
  isReactFile,
} from "../utils";

export function createRoleActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];
  const startLine = diagnostic.range.start.line;
  const line = document.lineAt(startLine);
  const lineText = line.text;

  // Collects the full opening tag so event handlers on subsequent lines are visible
  // to extractEventHandlers - reading only the opening line would miss multi-line JSX
  const fullOpeningTag = extractFullOpeningTag(document, startLine);
  const handlers = extractEventHandlers(fullOpeningTag);
  const suggestedRole = suggestRoleFromHandlers(handlers);

  const insertPos = findAttributeInsertPosition(lineText);
  const isReact = isReactFile(document.fileName);

  // Action 1 - Add the suggested role derived from the element's event handlers
  const roleAction = new vscode.CodeAction(
    `Add role="${suggestedRole}"`,
    vscode.CodeActionKind.QuickFix,
  );
  roleAction.diagnostics = [diagnostic];
  roleAction.isPreferred = true;
  roleAction.edit = new vscode.WorkspaceEdit();

  const newTextRole =
    lineText.slice(0, insertPos) +
    ` role="${suggestedRole}"` +
    lineText.slice(insertPos);

  roleAction.edit.replace(document.uri, line.range, newTextRole);
  actions.push(roleAction);

  // Actions 2 & 3 - Only offered for button and link roles since those are the
  // interactive roles that require keyboard focusability and activation support
  if (suggestedRole === "button" || suggestedRole === "link") {
    // tabIndex syntax differs between React ({0}) and plain HTML ("0")
    const tabIndexValue = isReact ? "{0}" : '"0"';

    // Action 2 - Add role + tabIndex so the element can receive keyboard focus
    const roleAndTabIndexAction = new vscode.CodeAction(
      `Add role="${suggestedRole}" + keyboard focus (tabIndex)`,
      vscode.CodeActionKind.QuickFix,
    );
    roleAndTabIndexAction.diagnostics = [diagnostic];
    roleAndTabIndexAction.edit = new vscode.WorkspaceEdit();

    const newTextRoleTab =
      lineText.slice(0, insertPos) +
      ` role="${suggestedRole}" tabIndex=${tabIndexValue}` +
      lineText.slice(insertPos);

    roleAndTabIndexAction.edit.replace(
      document.uri,
      line.range,
      newTextRoleTab,
    );
    actions.push(roleAndTabIndexAction);

    // Action 3 - Add role + tabIndex + onKeyDown for full keyboard activation (React only)
    // Reads the existing onClick handler from the full opening tag so the keyboard
    // handler calls the same function, keeping behaviour consistent
    if (isReact) {
      const keyboardAction = new vscode.CodeAction(
        `Add role="${suggestedRole}" + full keyboard support`,
        vscode.CodeActionKind.QuickFix,
      );
      keyboardAction.diagnostics = [diagnostic];
      keyboardAction.edit = new vscode.WorkspaceEdit();

      const onClickMatch = fullOpeningTag.match(/onClick\s*=\s*\{([^}]+)\}/);
      const clickHandler = onClickMatch ? onClickMatch[1].trim() : null;

      let keyDownInvocation: string;
      if (!clickHandler) {
        keyDownInvocation = "";
      } else if (/^[a-zA-Z_$][a-zA-Z0-9_$.]*$/.test(clickHandler)) {
        keyDownInvocation = `${clickHandler}(e);`;
      } else {
        keyDownInvocation = `(${clickHandler})();`;
      }

      const keyDownHandler = `(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ${keyDownInvocation} } }`;

      const newTextKeyboard =
        lineText.slice(0, insertPos) +
        ` role="${suggestedRole}" tabIndex={0} onKeyDown={${keyDownHandler}}` +
        lineText.slice(insertPos);

      keyboardAction.edit.replace(document.uri, line.range, newTextKeyboard);
      actions.push(keyboardAction);
    }
  }

  // Action 4 - Convert to semantic <button> (only when the element is a <div> or <span>
  // and the suggested role is "button", since a native element is always preferred)
  if (suggestedRole === "button" && lineText.match(/<(div|span)\b/i)) {
    const elementMatch = lineText.match(/<(div|span)\b/i);
    const elementType = elementMatch ? elementMatch[1] : "div";

    const convertToButtonAction = new vscode.CodeAction(
      `Convert <${elementType}> to <button> (recommended)`,
      vscode.CodeActionKind.QuickFix,
    );
    convertToButtonAction.diagnostics = [diagnostic];
    convertToButtonAction.edit = new vscode.WorkspaceEdit();

    // Scans forward to find the closing tag so multi-line elements are handled correctly
    const closingPattern = new RegExp(`</${elementType}>`, "i");
    let closingLine = startLine;
    for (let i = startLine; i < document.lineCount; i++) {
      if (closingPattern.test(document.lineAt(i).text)) {
        closingLine = i;
        break;
      }
    }

    const isMultiLine = closingLine !== startLine;

    if (isMultiLine) {
      // Replaces only the opening and closing tag lines separately to avoid
      // disturbing the inner content of multi-line elements
      const newOpenLine = lineText.replace(
        new RegExp(`<${elementType}\\b`, "i"),
        "<button",
      );
      convertToButtonAction.edit.replace(document.uri, line.range, newOpenLine);

      const closingLineObj = document.lineAt(closingLine);
      const newCloseLine = closingLineObj.text.replace(
        closingPattern,
        "</button>",
      );
      convertToButtonAction.edit.replace(
        document.uri,
        closingLineObj.range,
        newCloseLine,
      );
    } else {
      // Single-line: replaces both opening and closing tags in one operation
      const newTextButton = lineText
        .replace(new RegExp(`<${elementType}\\b`, "i"), "<button")
        .replace(closingPattern, "</button>");
      convertToButtonAction.edit.replace(
        document.uri,
        line.range,
        newTextButton,
      );
    }

    actions.push(convertToButtonAction);
  }

  return actions;
}

// Walks the document line-by-line from startLine, tracking JSX brace depth character
// by character, and returns everything up to and including the first > at depth 0.
// This ensures that a > inside a JSX expression (e.g. src={a > b ? x : y}) does
// not terminate collection early, mirroring the checker's own tag collection logic.
function extractFullOpeningTag(
  document: vscode.TextDocument,
  startLine: number,
): string {
  let fullTag = "";
  let depth = 0;

  for (
    let i = startLine;
    i < Math.min(document.lineCount, startLine + 50);
    i++
  ) {
    const currentLineText = document.lineAt(i).text;
    for (let j = 0; j < currentLineText.length; j++) {
      const char = currentLineText[j];
      fullTag += char;
      if (char === "{") depth++;
      if (char === "}") depth--;
      if (char === ">" && depth === 0) {
        return fullTag;
      }
    }
    fullTag += "\n";
  }

  return fullTag;
}
