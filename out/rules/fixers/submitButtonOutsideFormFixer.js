"use strict";
/**
 * Accessibility Fixer - Submit Button Outside Form
 *
 * Purpose:
 * Provides code actions to fix <button type="submit"> elements that appear outside
 * a <form> element. A submit button outside a form has no form to submit, which
 * breaks expected keyboard behaviour (Enter key submission) and makes the button's
 * purpose ambiguous to assistive technology users.
 *
 * Fix strategy:
 * 1. Extracts the full button element text and range using the shared getFullElementText
 *    utility so multi-line buttons are handled correctly
 * 2. Detects whether the button is self-closing so the wrapping action can choose
 *    between a simple wrap and a multi-line range replacement
 * 3. Offers up to four fix options:
 *    - Change type="submit" to type="button" (recommended - removes the submit intent)
 *    - Wrap the button with a <form> tag (when the submit intent should be preserved)
 *    - Remove the type="submit" attribute entirely (browser defaults to type="button")
 *    - Change to type="button" with an onClick handler stub (React files only)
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
exports.createSubmitButtonActions = createSubmitButtonActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createSubmitButtonActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const { fullText, fullRange } = (0, utils_1.getFullElementText)(document, diagnostic);
    const indent = document.lineAt(startLine).text.match(/^\s*/)?.[0] ?? "";
    // Action 1 - Change type="submit" to type="button" (recommended)
    // Removes the submit intent while keeping the button element and all other attributes
    const changeTypeAction = new vscode.CodeAction('Change type="submit" to type="button"', vscode.CodeActionKind.QuickFix);
    changeTypeAction.diagnostics = [diagnostic];
    changeTypeAction.isPreferred = true;
    changeTypeAction.edit = new vscode.WorkspaceEdit();
    // Matches both JSX ({'submit'}) and HTML ("submit") type attribute syntax
    const changedTypeText = fullText.replace(/type\s*=\s*(?:\{["']submit["']\}|["']submit["'])/gi, 'type="button"');
    changeTypeAction.edit.replace(document.uri, fullRange, changedTypeText);
    actions.push(changeTypeAction);
    // Action 2 - Wrap with <form> (preserves submit intent when a form context is needed)
    const wrapFormAction = new vscode.CodeAction("Wrap button with <form> tag", vscode.CodeActionKind.QuickFix);
    wrapFormAction.diagnostics = [diagnostic];
    wrapFormAction.edit = new vscode.WorkspaceEdit();
    // Self-closing buttons can be wrapped using the already-collected fullRange,
    // while paired buttons need their closing line found and a fresh range built
    const isSelfClosing = /\/>/.test(fullText) && !/<\/button>/i.test(fullText);
    if (isSelfClosing) {
        wrapFormAction.edit.replace(document.uri, fullRange, `${indent}<form>\n${fullText}\n${indent}</form>`);
    }
    else {
        const closingLine = (0, utils_1.findElementClosingLine)(document, startLine, "button");
        if (closingLine !== -1) {
            const closingLineText = document.lineAt(closingLine).text;
            const wrapRange = new vscode.Range(startLine, 0, closingLine, closingLineText.length);
            // Collects all lines between opening and closing tags to preserve indentation
            let buttonLines = "";
            for (let i = startLine; i <= closingLine; i++) {
                buttonLines += document.lineAt(i).text;
                if (i < closingLine)
                    buttonLines += "\n";
            }
            wrapFormAction.edit.replace(document.uri, wrapRange, `${indent}<form>\n${buttonLines}\n${indent}</form>`);
        }
    }
    actions.push(wrapFormAction);
    // Action 3 - Remove type="submit" entirely (browser treats a button without a type
    // as type="button" by default, which is the safest fallback)
    const removeTypeAction = new vscode.CodeAction('Remove type="submit" attribute (defaults to type="button")', vscode.CodeActionKind.QuickFix);
    removeTypeAction.diagnostics = [diagnostic];
    removeTypeAction.edit = new vscode.WorkspaceEdit();
    // Includes leading whitespace in the match to avoid leaving a stray space
    const removedTypeText = fullText.replace(/\s*type\s*=\s*(?:\{["']submit["']\}|["']submit["'])/gi, "");
    removeTypeAction.edit.replace(document.uri, fullRange, removedTypeText);
    actions.push(removeTypeAction);
    // Action 4 - Change to type="button" with an onClick handler stub (React files only)
    // Provides a named handleSubmit placeholder so the developer has a clear hook
    // to wire up the submission logic without needing to wrap in a form
    const isReactFile = document.fileName.endsWith(".tsx") || document.fileName.endsWith(".jsx");
    if (isReactFile) {
        const addOnClickAction = new vscode.CodeAction('Change to type="button" with onClick handler', vscode.CodeActionKind.QuickFix);
        addOnClickAction.diagnostics = [diagnostic];
        addOnClickAction.edit = new vscode.WorkspaceEdit();
        const withHandlerText = fullText
            .replace(/type\s*=\s*(?:\{["']submit["']\}|["']submit["'])/gi, 'type="button"')
            .replace(/(<button\b[^>]*)>/i, "$1 onClick={handleSubmit}>");
        addOnClickAction.edit.replace(document.uri, fullRange, withHandlerText);
        actions.push(addOnClickAction);
    }
    return actions;
}
