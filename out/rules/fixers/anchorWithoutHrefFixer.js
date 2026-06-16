"use strict";
/**
 * Accessibility Fixer - Anchor Without Href
 *
 * Purpose:
 * Provides code actions to fix <a> elements that are missing a valid href attribute.
 * Anchors without href are not keyboard-focusable and are semantically incorrect for
 * interactive elements, making them inaccessible to keyboard and assistive technology users.
 *
 * Fix strategy:
 * 1. Collects the full anchor element text across single or multi-line diagnostic ranges
 * 2. Strips any existing (broken) href from the anchor before applying fixes
 * 3. Offers three fix options:
 *    - Convert the <a> to a <button> (recommended for purely interactive elements)
 *    - Insert a real href destination (recommended for broken navigation links)
 *    - Add role="button" and tabIndex={0} to keep the <a> but make it semantically correct
 * 4. The href fix is only offered when no interactive event handlers are detected,
 *    since an onClick handler signals intentional button behaviour rather than navigation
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
exports.createAnchorToButtonActions = createAnchorToButtonActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createAnchorToButtonActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full anchor text, handling both single-line and multi-line elements
    let fullAnchorText = "";
    for (let i = startLine; i <= endLine; i++) {
        const line = document.lineAt(i);
        if (i === startLine && i === endLine) {
            fullAnchorText = line.text.substring(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            fullAnchorText += line.text.substring(diagnostic.range.start.character);
            fullAnchorText += "\n";
        }
        else if (i === endLine) {
            fullAnchorText += line.text.substring(0, diagnostic.range.end.character);
        }
        else {
            fullAnchorText += line.text;
            fullAnchorText += "\n";
        }
    }
    const anchorRange = new vscode.Range(startLine, diagnostic.range.start.character, endLine, diagnostic.range.end.character);
    // Strips any broken href before building fix variants so we never
    // produce duplicate or conflicting href attributes in the output
    const anchorTextWithoutHref = (0, utils_1.removeAttributeFromTag)(fullAnchorText, "href");
    // Action 1 - Convert <a> to <button> (recommended fix for purely interactive anchors)
    const convertToButtonAction = new vscode.CodeAction("Convert <a> to <button> (recommended)", vscode.CodeActionKind.QuickFix);
    convertToButtonAction.diagnostics = [diagnostic];
    convertToButtonAction.isPreferred = true;
    convertToButtonAction.edit = new vscode.WorkspaceEdit();
    const newButtonText = anchorTextWithoutHref
        .replace(/<a\b/i, "<button")
        .replace(/<\/a>/i, "</button>");
    convertToButtonAction.edit.replace(document.uri, anchorRange, newButtonText);
    actions.push(convertToButtonAction);
    // Action 2 - Add a real href destination (quick fix for broken links)
    // Only offered when no interactive event handlers are present, since onClick
    // signals intentional button behaviour rather than navigation
    const hasInteractiveHandler = /\bon(Click|KeyDown|KeyUp|KeyPress|MouseDown)\s*=/i.test(fullAnchorText);
    if (!hasInteractiveHandler) {
        const addHrefAction = new vscode.CodeAction("Add a real href destination (broken link fix)", vscode.CodeActionKind.QuickFix);
        addHrefAction.diagnostics = [diagnostic];
        addHrefAction.edit = new vscode.WorkspaceEdit();
        // Inserts the href immediately after the tag name to preserve attribute order
        const hrefInsertPos = (0, utils_1.tagNameEndIndex)(anchorTextWithoutHref);
        const newTextWithHref = anchorTextWithoutHref.slice(0, hrefInsertPos) +
            ' href="/path-to-destination"' +
            anchorTextWithoutHref.slice(hrefInsertPos);
        addHrefAction.edit.replace(document.uri, anchorRange, newTextWithHref);
        actions.push(addHrefAction);
    }
    // Action 3 - Add role="button" (keep as <a> but make it semantically correct)
    // Strips any existing role first to avoid duplicate role attributes in the output
    const addRoleAction = new vscode.CodeAction('Add role="button" (keep as <a>)', vscode.CodeActionKind.QuickFix);
    addRoleAction.diagnostics = [diagnostic];
    addRoleAction.edit = new vscode.WorkspaceEdit();
    const anchorBaseForRole = (0, utils_1.removeAttributeFromTag)(anchorTextWithoutHref, "role");
    const roleInsertPos = (0, utils_1.tagNameEndIndex)(anchorBaseForRole);
    const newTextWithRole = anchorBaseForRole.slice(0, roleInsertPos) +
        ' role="button" tabIndex={0}' +
        anchorBaseForRole.slice(roleInsertPos);
    addRoleAction.edit.replace(document.uri, anchorRange, newTextWithRole);
    actions.push(addRoleAction);
    return actions;
}
