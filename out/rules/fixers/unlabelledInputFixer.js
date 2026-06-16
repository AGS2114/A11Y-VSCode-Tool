"use strict";
/**
 * Accessibility Fixer - Unlabelled Input
 *
 * Purpose:
 * Provides code actions to fix <input> elements that have no associated accessible
 * label. Screen readers announce unlabelled inputs only by their type (e.g. "text,
 * edit text"), giving users no information about what value to enter. This fixer
 * is a lightweight complement to missingFormLabelFixer, operating solely on the
 * single flagged line rather than collecting multi-line element text.
 *
 * Fix strategy:
 * 1. Reads the id, name, and type attributes from the flagged line
 * 2. Derives a human-readable label from name or id, falling back to "Input field"
 * 3. Detects React/JSX files to use the correct htmlFor vs for attribute name
 * 4. Offers two fix options:
 *    - Add aria-label directly on the input element (no DOM structure changes)
 *    - Wrap the input with a <label htmlFor/for> element (only offered when the
 *      input already has an id, so the label association is valid)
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
exports.createInputLabelActions = createInputLabelActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createInputLabelActions(document, diagnostic) {
    const actions = [];
    const line = document.lineAt(diagnostic.range.start.line);
    const lineText = line.text;
    // Collect the full opening tag across multiple lines (handles multiline JSX inputs)
    // so that attribute checks see the complete tag rather than just the first line.
    const fullOpeningTag = extractFullOpeningTag(document, diagnostic.range.start.line);
    // Reads id, name, and type from the full opening tag to derive a label and determine
    // which fix actions can be safely offered
    const idMatch = fullOpeningTag.match(/\bid\s*=\s*["']([^"']+)["']/);
    const nameMatch = fullOpeningTag.match(/\bname\s*=\s*["']([^"']+)["']/);
    const typeMatch = fullOpeningTag.match(/\btype\s*=\s*["']([^"']+)["']/);
    const inputId = idMatch ? idMatch[1] : null;
    const inputName = nameMatch ? nameMatch[1] : null;
    // Derives a human-readable label from name or id by expanding camelCase,
    // kebab-case, and snake_case into space-separated capitalised words
    let labelText = "Input field";
    if (inputName) {
        labelText = inputName
            .replace(/([A-Z])/g, " $1")
            .replace(/[-_]/g, " ")
            .trim()
            .split(" ")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
    }
    else if (inputId) {
        labelText = inputId
            .replace(/([A-Z])/g, " $1")
            .replace(/[-_]/g, " ")
            .trim()
            .split(" ")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
    }
    // Uses htmlFor in React/JSX files and for in plain HTML
    const isReactFile = document.fileName.endsWith(".tsx") || document.fileName.endsWith(".jsx");
    const labelAttr = isReactFile ? "htmlFor" : "for";
    // Action 1 - Add aria-label directly on the input element
    const alreadyLabelled = /aria-label\s*=/i.test(fullOpeningTag);
    if (!alreadyLabelled) {
        const ariaLabelAction = new vscode.CodeAction(`Add aria-label="${labelText}"`, vscode.CodeActionKind.QuickFix);
        ariaLabelAction.diagnostics = [diagnostic];
        ariaLabelAction.isPreferred = true;
        ariaLabelAction.edit = new vscode.WorkspaceEdit();
        const insertPos = (0, utils_1.findAttributeInsertPosition)(lineText);
        const newTextAriaLabel = lineText.slice(0, insertPos) +
            ` aria-label="${labelText}"` +
            lineText.slice(insertPos);
        ariaLabelAction.edit.replace(document.uri, line.range, newTextAriaLabel);
        actions.push(ariaLabelAction);
    }
    // Action 2 - Add a <label> wrapper pointing to the input's id
    // Only offered when the input already has an id so the htmlFor/for association is valid
    if (inputId) {
        const wrapLabelAction = new vscode.CodeAction(`Wrap with <label ${labelAttr}="${inputId}">`, vscode.CodeActionKind.QuickFix);
        wrapLabelAction.diagnostics = [diagnostic];
        wrapLabelAction.edit = new vscode.WorkspaceEdit();
        const indent = lineText.match(/^\s*/)?.[0] || "";
        const newTextWrapped = `${indent}<label ${labelAttr}="${inputId}">${labelText}</label>\n${lineText}`;
        wrapLabelAction.edit.replace(document.uri, line.range, newTextWrapped);
        actions.push(wrapLabelAction);
    }
    return actions;
}
/**
 * Walks the document line-by-line from startLine, tracking JSX brace depth
 * character by character, and returns everything up to and including the first
 * ">" at brace depth 0. This ensures a ">" inside a JSX expression such as
 * accept={condition > 0 ? "image/*" : "*"} does not terminate collection early.
 */
function extractFullOpeningTag(document, startLine) {
    let fullTag = "";
    let depth = 0;
    for (let i = startLine; i < Math.min(document.lineCount, startLine + 50); i++) {
        const currentLineText = document.lineAt(i).text;
        for (let j = 0; j < currentLineText.length; j++) {
            const char = currentLineText[j];
            fullTag += char;
            if (char === "{")
                depth++;
            if (char === "}")
                depth--;
            if (char === ">" && depth === 0) {
                return fullTag;
            }
        }
        fullTag += "\n";
    }
    return fullTag;
}
