"use strict";
/**
 * Accessibility Fixer - Heading Used For Styling
 *
 * Purpose:
 * Provides code actions to fix heading elements (<h1>–<h6>) that are used purely for
 * their visual size or weight rather than to denote document structure. Misusing headings
 * pollutes the page outline and causes screen reader users to navigate to content that
 * is not a true section heading.
 *
 * Fix strategy:
 * 1. Collects the full heading element text across single or multi-line diagnostic ranges
 * 2. Performs a forward-scan fallback if the closing tag was not captured in the range,
 *    extending fullHeadingText line-by-line until the closing tag is found
 * 3. Extracts the heading level and existing attributes to carry them across to the replacement
 * 4. Offers three fix options:
 *    - Convert to <span> with an equivalent Tailwind size class (recommended)
 *    - Convert to <div> (block-level, no semantic meaning)
 *    - Convert to <p> with an inner <strong> (inline text only)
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
exports.createHeadingUsedForStylingActions = createHeadingUsedForStylingActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
// Maps heading levels to visually equivalent Tailwind text-size classes
const HEADING_TAILWIND_SIZE = {
    "1": "text-4xl",
    "2": "text-3xl",
    "3": "text-2xl",
    "4": "text-xl",
    "5": "text-lg",
    "6": "text-base",
};
function createHeadingUsedForStylingActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full heading text, handling both single-line and multi-line elements
    let fullHeadingText = "";
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (i === startLine && i === endLine) {
            fullHeadingText = lineText.slice(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            fullHeadingText +=
                lineText.slice(diagnostic.range.start.character) + "\n";
        }
        else if (i === endLine) {
            fullHeadingText += lineText.slice(0, diagnostic.range.end.character);
        }
        else {
            fullHeadingText += lineText + "\n";
        }
    }
    // Extracts the heading level to build the correct closing tag pattern and
    // to look up the equivalent Tailwind size class for the span replacement
    const headingMatch = fullHeadingText.match(/<h([1-6])\b/i);
    if (!headingMatch)
        return actions;
    const level = headingMatch[1];
    const closeTagStr = `</h${level}>`;
    let effectiveEndLine = endLine;
    let effectiveEndChar = diagnostic.range.end.character;
    // Forward-scan fallback: if the diagnostic range ends before the closing tag
    // (e.g. the checker captured only the opening tag line), extend fullHeadingText
    // line-by-line until the closing tag is found, updating the effective end position
    if (!fullHeadingText.includes(closeTagStr)) {
        for (let i = endLine; i < Math.min(document.lineCount, endLine + 10); i++) {
            const lineText = document.lineAt(i).text;
            const searchFrom = i === endLine ? effectiveEndChar : 0;
            const idx = lineText.indexOf(closeTagStr, searchFrom);
            if (idx !== -1) {
                fullHeadingText += lineText.slice(effectiveEndChar, idx + closeTagStr.length);
                effectiveEndLine = i;
                effectiveEndChar = idx + closeTagStr.length;
                break;
            }
            else {
                fullHeadingText += lineText.slice(effectiveEndChar) + "\n";
                effectiveEndChar = 0;
            }
        }
    }
    // If the closing tag still cannot be found, no safe replacement can be made
    if (!fullHeadingText.includes(closeTagStr))
        return actions;
    // Uses the extended range so the WorkspaceEdit covers the full element including
    // any lines beyond the original diagnostic range
    const headingRange = new vscode.Range(startLine, diagnostic.range.start.character, effectiveEndLine, effectiveEndChar);
    const openTagClosePos = (0, utils_1.findAttributeInsertPosition)(fullHeadingText);
    const attributes = fullHeadingText.slice(2 + level.length, openTagClosePos);
    const isReactFile = /\.(tsx|jsx|js)$/.test(document.fileName);
    const classAttr = isReactFile ? "className" : "class";
    const existingClassMatch = fullHeadingText.match(/(?:className|class)\s*=\s*["']([^"']+)["']/i);
    const existingClass = existingClassMatch ? existingClassMatch[1] : "";
    const tailwindSize = HEADING_TAILWIND_SIZE[level];
    // Replaces only the last occurrence of the closing tag to avoid corrupting any
    // nested elements that happen to contain an identical tag string
    function replaceLastCloseTag(text, from, to) {
        const idx = text.lastIndexOf(from);
        if (idx === -1)
            return text;
        return text.slice(0, idx) + to + text.slice(idx + from.length);
    }
    // Action 1 - Convert to <span> with Tailwind size class (recommended)
    // If the heading already has a class, preserves it rather than adding a duplicate size class
    const convertToSpanAction = new vscode.CodeAction(`Convert <h${level}> to <span> (recommended)`, vscode.CodeActionKind.QuickFix);
    convertToSpanAction.diagnostics = [diagnostic];
    convertToSpanAction.isPreferred = true;
    convertToSpanAction.edit = new vscode.WorkspaceEdit();
    let newSpanText = fullHeadingText.replace(new RegExp(`<h${level}\\b`, "i"), existingClass ? "<span" : `<span ${classAttr}="${tailwindSize} font-bold"`);
    newSpanText = replaceLastCloseTag(newSpanText, closeTagStr, "</span>");
    convertToSpanAction.edit.replace(document.uri, headingRange, newSpanText);
    actions.push(convertToSpanAction);
    // Action 2 - Convert to <div> (block-level container with no semantic meaning)
    const convertToDivAction = new vscode.CodeAction(`Convert <h${level}> to <div>`, vscode.CodeActionKind.QuickFix);
    convertToDivAction.diagnostics = [diagnostic];
    convertToDivAction.edit = new vscode.WorkspaceEdit();
    let newDivText = fullHeadingText.replace(new RegExp(`<h${level}\\b`, "i"), "<div");
    newDivText = replaceLastCloseTag(newDivText, closeTagStr, "</div>");
    convertToDivAction.edit.replace(document.uri, headingRange, newDivText);
    actions.push(convertToDivAction);
    // Action 3 - Convert to <p> with <strong> (suitable for inline text-only headings)
    // Carries the original attributes across to the <p> element to preserve styling
    const convertToPAction = new vscode.CodeAction(`Convert <h${level}> to <p> with <strong> (inline text only)`, vscode.CodeActionKind.QuickFix);
    convertToPAction.diagnostics = [diagnostic];
    convertToPAction.edit = new vscode.WorkspaceEdit();
    let newPText = fullHeadingText.replace(new RegExp(`<h${level}\\b[^>]*>`, "i"), `<p${attributes}><strong>`);
    newPText = replaceLastCloseTag(newPText, closeTagStr, "</strong></p>");
    convertToPAction.edit.replace(document.uri, headingRange, newPText);
    actions.push(convertToPAction);
    return actions;
}
