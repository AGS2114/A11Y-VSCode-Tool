"use strict";
/**
 * Accessibility Fixer - Missing Focus Indicator
 *
 * Purpose:
 * Provides code actions to fix elements that suppress the browser's default focus
 * outline (typically via outline: none or focus:outline-none) without providing an
 * alternative visible focus indicator. Removing focus outlines without a replacement
 * makes keyboard navigation impossible to follow for sighted keyboard users.
 *
 * Fix strategy:
 * 1. Collects the full flagged range text and detects whether it is a Tailwind
 *    className string, a JSX inline style object, or a plain CSS block
 * 2. Delegates to a context-specific action builder based on the detected format:
 *    - Tailwind: replaces focus:outline-none with utility class alternatives
 *    - JSX inline: replaces outline: "none" with style object alternatives
 *    - CSS block: replaces outline: none with property-based alternatives
 * 3. Each context offers multiple replacement strategies (box-shadow ring, border,
 *    restored outline) and a remove action to restore the browser default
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
exports.createFocusIndicatorActions = createFocusIndicatorActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createFocusIndicatorActions(document, diagnostic) {
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full flagged text to detect which styling format is in use
    let rangeText = "";
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (i === startLine && i === endLine) {
            rangeText = lineText.substring(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            rangeText += lineText.substring(diagnostic.range.start.character) + "\n";
        }
        else if (i === endLine) {
            rangeText += lineText.substring(0, diagnostic.range.end.character);
        }
        else {
            rangeText += lineText + "\n";
        }
    }
    // Detects whether this is a Tailwind className attribute, a JSX inline style object,
    // or a CSS block, and routes to the appropriate set of fix actions
    const isTailwind = startLine === endLine && /(?:className|class)\s*=/.test(rangeText);
    const isJsxInline = !isTailwind && /style\s*=/.test(rangeText);
    if (isTailwind) {
        return createTailwindActions(document, diagnostic, rangeText);
    }
    else if (isJsxInline) {
        return createJsxInlineActions(document, diagnostic, rangeText);
    }
    else {
        return createCssBlockActions(document, diagnostic, rangeText);
    }
}
// Builds fix actions for plain CSS blocks containing outline: none or outline: 0
function createCssBlockActions(document, diagnostic, rangeText) {
    const actions = [];
    const range = diagnostic.range;
    const outlineMatch = rangeText.match(/^([ \t]*)outline\s*:\s*(?:none|0)\s*;?/m);
    const indent = outlineMatch ? outlineMatch[1] : "  ";
    // Action 1 - Replace outline: none with a box-shadow focus ring (recommended)
    const shadowAction = new vscode.CodeAction("Add box-shadow focus ring (replace outline: none)", vscode.CodeActionKind.QuickFix);
    shadowAction.diagnostics = [diagnostic];
    shadowAction.isPreferred = true;
    shadowAction.edit = new vscode.WorkspaceEdit();
    const withShadow = (0, utils_1.replaceOutlineInCss)(rangeText, `${indent}outline: none;\n${indent}box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.5);`);
    shadowAction.edit.replace(document.uri, range, withShadow);
    actions.push(shadowAction);
    // Action 2 - Replace outline: none with a visible border
    const borderAction = new vscode.CodeAction("Add border focus indicator (replace outline: none)", vscode.CodeActionKind.QuickFix);
    borderAction.diagnostics = [diagnostic];
    borderAction.edit = new vscode.WorkspaceEdit();
    const withBorder = (0, utils_1.replaceOutlineInCss)(rangeText, `${indent}outline: none;\n${indent}border: 2px solid #3b82f6;`);
    borderAction.edit.replace(document.uri, range, withBorder);
    actions.push(borderAction);
    // Action 3 - Restore a fully visible outline
    const restoreAction = new vscode.CodeAction("Restore visible outline (2px solid)", vscode.CodeActionKind.QuickFix);
    restoreAction.diagnostics = [diagnostic];
    restoreAction.edit = new vscode.WorkspaceEdit();
    const withOutline = (0, utils_1.replaceOutlineInCss)(rangeText, `${indent}outline: 2px solid #3b82f6;\n${indent}outline-offset: 2px;`);
    restoreAction.edit.replace(document.uri, range, withOutline);
    actions.push(restoreAction);
    // Action 4 - Remove the outline: none declaration entirely to restore the browser default
    const removeLineAction = new vscode.CodeAction("Remove outline: none declaration", vscode.CodeActionKind.QuickFix);
    removeLineAction.diagnostics = [diagnostic];
    removeLineAction.edit = new vscode.WorkspaceEdit();
    const withoutOutline = rangeText.replace(/[ \t]*outline\s*:\s*(?:none|0)\s*;?[ \t]*\n?/gm, "");
    removeLineAction.edit.replace(document.uri, range, withoutOutline);
    actions.push(removeLineAction);
    return actions;
}
// Builds fix actions for JSX inline style objects containing outline: "none"
function createJsxInlineActions(document, diagnostic, rangeText) {
    const actions = [];
    const range = diagnostic.range;
    // Action 1 - Add a boxShadow ring alongside the existing outline: "none"
    const shadowAction = new vscode.CodeAction("Add boxShadow focus ring (replace outline: none)", vscode.CodeActionKind.QuickFix);
    shadowAction.diagnostics = [diagnostic];
    shadowAction.isPreferred = true;
    shadowAction.edit = new vscode.WorkspaceEdit();
    const withShadow = rangeText.replace(/outline\s*:\s*["']none["']/i, 'outline: "none", boxShadow: "0 0 0 3px rgba(59, 130, 246, 0.5)"');
    shadowAction.edit.replace(document.uri, range, withShadow);
    actions.push(shadowAction);
    // Action 2 - Replace with a visible inline outline style
    const restoreAction = new vscode.CodeAction('Replace with outline: "2px solid #3b82f6"', vscode.CodeActionKind.QuickFix);
    restoreAction.diagnostics = [diagnostic];
    restoreAction.edit = new vscode.WorkspaceEdit();
    const withOutline = rangeText.replace(/outline\s*:\s*["']none["']/i, 'outline: "2px solid #3b82f6"');
    restoreAction.edit.replace(document.uri, range, withOutline);
    actions.push(restoreAction);
    // Action 3 - Remove the outline property entirely to restore the browser default
    const removeAction = new vscode.CodeAction("Remove outline: none property", vscode.CodeActionKind.QuickFix);
    removeAction.diagnostics = [diagnostic];
    removeAction.edit = new vscode.WorkspaceEdit();
    const withoutOutline = rangeText
        .replace(/,?\s*outline\s*:\s*["']none["']\s*,?/i, (match) => {
        return match.startsWith(",") || match.endsWith(",") ? "" : "";
    })
        .replace(/,(\s*,)+/g, ",")
        .replace(/\{\s*,/g, "{")
        .replace(/,\s*\}/g, "}");
    removeAction.edit.replace(document.uri, range, withoutOutline);
    actions.push(removeAction);
    // Action 4 - Replace the inline style with a TODO comment pointing to a CSS class
    // This is the recommended long-term pattern since :focus pseudo-class styles
    // cannot be expressed in inline style objects
    const moveToClassAction = new vscode.CodeAction("Use a CSS class for :focus styles instead (recommended pattern)", vscode.CodeActionKind.QuickFix);
    moveToClassAction.diagnostics = [diagnostic];
    moveToClassAction.edit = new vscode.WorkspaceEdit();
    const withClassHint = rangeText.replace(/style\s*=\s*\{\{[^}]*outline\s*:\s*["']none["'][^}]*\}\}/i, "{/* TODO: move focus styles to CSS: .my-element:focus { box-shadow: 0 0 0 3px rgba(59,130,246,0.5); } */}");
    moveToClassAction.edit.replace(document.uri, range, withClassHint);
    actions.push(moveToClassAction);
    return actions;
}
// Builds fix actions for Tailwind className strings containing focus:outline-none
function createTailwindActions(document, diagnostic, rangeText) {
    const actions = [];
    const range = diagnostic.range;
    // Action 1 - Add focus:ring-2 focus:ring-blue-500 (Tailwind focus ring)
    const ringAction = new vscode.CodeAction("Add focus:ring-2 focus:ring-blue-500 (Tailwind focus ring)", vscode.CodeActionKind.QuickFix);
    ringAction.diagnostics = [diagnostic];
    ringAction.isPreferred = true;
    ringAction.edit = new vscode.WorkspaceEdit();
    const withRing = (0, utils_1.insertAfterFocusOutlineNone)(rangeText, "focus:ring-2 focus:ring-blue-500 focus:ring-offset-2");
    ringAction.edit.replace(document.uri, range, withRing);
    actions.push(ringAction);
    // Action 2 - Add focus:border-2 focus:border-blue-500 (Tailwind border)
    const borderAction = new vscode.CodeAction("Add focus:border-2 focus:border-blue-500 (Tailwind border)", vscode.CodeActionKind.QuickFix);
    borderAction.diagnostics = [diagnostic];
    borderAction.edit = new vscode.WorkspaceEdit();
    const withBorder = (0, utils_1.insertAfterFocusOutlineNone)(rangeText, "focus:border-2 focus:border-blue-500");
    borderAction.edit.replace(document.uri, range, withBorder);
    actions.push(borderAction);
    // Action 3 - Remove focus:outline-none entirely to restore the browser default focus outline
    const removeAction = new vscode.CodeAction("Remove focus:outline-none (restore browser default focus outline)", vscode.CodeActionKind.QuickFix);
    removeAction.diagnostics = [diagnostic];
    removeAction.edit = new vscode.WorkspaceEdit();
    const withoutFocusNone = rangeText
        .replace(/\bfocus:outline-none\b\s*/g, "")
        .replace(/\s+"/g, '"')
        .replace(/"\s+/g, '"');
    removeAction.edit.replace(document.uri, range, withoutFocusNone);
    actions.push(removeAction);
    // Action 4 - Replace with explicit focus:outline utilities for maximum browser compatibility
    const outlineAction = new vscode.CodeAction("Replace with focus:outline focus:outline-2 focus:outline-blue-500", vscode.CodeActionKind.QuickFix);
    outlineAction.diagnostics = [diagnostic];
    outlineAction.edit = new vscode.WorkspaceEdit();
    const withOutline = rangeText.replace(/\bfocus:outline-none\b/g, "focus:outline focus:outline-2 focus:outline-blue-500 focus:outline-offset-2");
    outlineAction.edit.replace(document.uri, range, withOutline);
    actions.push(outlineAction);
    return actions;
}
