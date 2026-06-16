"use strict";
/**
 * Accessibility Fixer - Empty Button
 *
 * Purpose:
 * Provides code actions to fix <button> elements that have no accessible name.
 * Buttons without visible text or an aria-label are announced as "button" by screen
 * readers with no context, making them unusable for assistive technology users.
 *
 * Fix strategy:
 * 1. Collects the full button element text across single or multi-line diagnostic ranges
 * 2. Infers a label from surrounding context (icon name, className, sibling content)
 * 3. Detects whether the button is icon-only to determine which fix to prefer
 * 4. Offers three fix options:
 *    - Add aria-label (preferred for icon-only buttons with no visible text to add)
 *    - Add visible inner text (preferred for text buttons, as screen readers read it by default)
 *    - Remove the empty button entirely
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createButtonTextActions = createButtonTextActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createButtonTextActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full button text, handling both single-line and multi-line elements
    let fullButtonText = "";
    for (let i = startLine; i <= endLine; i++) {
        const line = document.lineAt(i);
        if (i === startLine && i === endLine) {
            fullButtonText = line.text.substring(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            fullButtonText += line.text.substring(diagnostic.range.start.character);
            fullButtonText += "\n";
        }
        else if (i === endLine) {
            fullButtonText += line.text.substring(0, diagnostic.range.end.character);
        }
        else {
            fullButtonText += line.text;
            fullButtonText += "\n";
        }
    }
    const buttonRange = new vscode.Range(startLine, diagnostic.range.start.character, endLine, diagnostic.range.end.character);
    // Infers an accessible label from the button's existing content and context,
    // and detects icon-only buttons to determine which fix action to mark as preferred
    const buttonText = (0, utils_1.inferButtonLabel)(fullButtonText);
    const iconOnly = (0, utils_1.looksLikeIconButton)(fullButtonText);
    const insertPos = (0, utils_1.findAttributeInsertPosition)(fullButtonText);
    const ariaInsertPos = (0, utils_1.tagNameEndIndex)(fullButtonText);
    // Action 1 - Add aria-label, preferred for icon-only buttons where there is no visible text to add
    const ariaLabelAction = new vscode.CodeAction(`Add aria-label="${buttonText}"`, vscode.CodeActionKind.QuickFix);
    ariaLabelAction.diagnostics = [diagnostic];
    ariaLabelAction.isPreferred = iconOnly;
    ariaLabelAction.edit = new vscode.WorkspaceEdit();
    const newButtonAriaLabel = fullButtonText.slice(0, ariaInsertPos) +
        ` aria-label="${buttonText}"` +
        fullButtonText.slice(ariaInsertPos);
    ariaLabelAction.edit.replace(document.uri, buttonRange, newButtonAriaLabel);
    actions.push(ariaLabelAction);
    // Action 2 - Add visible inner text, preferred for text buttons since screen readers
    // will read visible text by default without needing an explicit aria-label
    const addTextAction = new vscode.CodeAction(`Add text: "${buttonText}"`, vscode.CodeActionKind.QuickFix);
    addTextAction.diagnostics = [diagnostic];
    addTextAction.isPreferred = !iconOnly;
    addTextAction.edit = new vscode.WorkspaceEdit();
    const newButtonWithText = fullButtonText.slice(0, insertPos + 1) +
        buttonText +
        fullButtonText.slice(insertPos + 1);
    addTextAction.edit.replace(document.uri, buttonRange, newButtonWithText);
    actions.push(addTextAction);
    // Action 3 - Remove the empty button entirely if it serves no purpose
    const removeAction = new vscode.CodeAction("Remove empty <button> (delete element)", vscode.CodeActionKind.QuickFix);
    removeAction.diagnostics = [diagnostic];
    removeAction.edit = new vscode.WorkspaceEdit();
    removeAction.edit.delete(document.uri, buttonRange);
    actions.push(removeAction);
    return actions;
}
