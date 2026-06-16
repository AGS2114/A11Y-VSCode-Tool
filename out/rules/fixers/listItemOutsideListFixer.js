"use strict";
/**
 * Accessibility Fixer - List Item Outside List
 *
 * Purpose:
 * Provides code actions to fix <li> elements that appear outside a parent <ul> or <ol>.
 * List items without a valid list parent are invalid HTML and cause screen readers to
 * announce them without the list context (e.g. "1 of N items") that aids navigation.
 *
 * Fix strategy:
 * 1. Locates the flagged <li> and scans forward to find its closing </li>, establishing
 *    whether the element spans a single or multiple lines
 * 2. Indents all captured lines consistently before wrapping
 * 3. Offers three fix options:
 *    - Wrap with <ul> (recommended for most unordered content)
 *    - Wrap with <ol> (for sequentially ordered content)
 *    - Convert to <div> (when the list semantics are not wanted at all)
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
exports.createListItemActions = createListItemActions;
const vscode = __importStar(require("vscode"));
function createListItemActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const line = document.lineAt(startLine);
    const lineText = line.text;
    const indent = lineText.match(/^\s*/)?.[0] ?? "";
    const innerIndent = indent + "  ";
    // Scans forward from the flagged line to find the closing </li> so we can
    // build an accurate multi-line range for the wrapping replacements
    let closingLine = startLine;
    for (let i = startLine; i < document.lineCount; i++) {
        if (document.lineAt(i).text.includes("</li>")) {
            closingLine = i;
            break;
        }
    }
    const isMultiLine = closingLine !== startLine;
    // Action 1 - Wrap with <ul> (recommended for most unordered list content)
    const wrapUlAction = new vscode.CodeAction("Wrap <li> with <ul> (unordered list)", vscode.CodeActionKind.QuickFix);
    wrapUlAction.diagnostics = [diagnostic];
    wrapUlAction.isPreferred = true;
    wrapUlAction.edit = new vscode.WorkspaceEdit();
    // Collects all lines of the <li> element and adds one level of indentation
    // before inserting them between the new <ul> open and close tags
    const liLines = [];
    for (let i = startLine; i <= closingLine; i++) {
        liLines.push(innerIndent + document.lineAt(i).text.trimStart());
    }
    const indentedBlock = liLines.join("\n");
    wrapUlAction.edit.replace(document.uri, new vscode.Range(startLine, 0, closingLine, document.lineAt(closingLine).text.length), `${indent}<ul>\n${indentedBlock}\n${indent}</ul>`);
    actions.push(wrapUlAction);
    // Action 2 - Wrap with <ol> (for sequentially ordered content)
    const wrapOlAction = new vscode.CodeAction("Wrap <li> with <ol> (ordered list)", vscode.CodeActionKind.QuickFix);
    wrapOlAction.diagnostics = [diagnostic];
    wrapOlAction.edit = new vscode.WorkspaceEdit();
    wrapOlAction.edit.replace(document.uri, new vscode.Range(startLine, 0, closingLine, document.lineAt(closingLine).text.length), `${indent}<ol>\n${indentedBlock}\n${indent}</ol>`);
    actions.push(wrapOlAction);
    // Action 3 - Convert <li> to <div> when list semantics are not wanted
    // For multi-line elements, replaces only the opening and closing tag lines separately
    // to avoid disturbing the inner content
    const convertDivAction = new vscode.CodeAction("Convert <li> to <div> (not a list item)", vscode.CodeActionKind.QuickFix);
    convertDivAction.diagnostics = [diagnostic];
    convertDivAction.edit = new vscode.WorkspaceEdit();
    if (isMultiLine) {
        const newOpenText = lineText.replace(/<li\b/i, "<div");
        convertDivAction.edit.replace(document.uri, line.range, newOpenText);
        const closingLineObj = document.lineAt(closingLine);
        const newCloseText = closingLineObj.text.replace(/<\/li>/i, "</div>");
        convertDivAction.edit.replace(document.uri, closingLineObj.range, newCloseText);
    }
    else {
        const newLineText = lineText
            .replace(/<li\b/i, "<div")
            .replace(/<\/li>/i, "</div>");
        convertDivAction.edit.replace(document.uri, line.range, newLineText);
    }
    actions.push(convertDivAction);
    return actions;
}
