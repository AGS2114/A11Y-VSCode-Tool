"use strict";
/**
 * Accessibility Fixer - Missing Nav Landmark
 *
 * Purpose:
 * Provides code actions to fix elements that contain navigation links but lack the
 * correct semantic landmark. Without a <nav> element or role="navigation", screen reader
 * users cannot use landmark navigation to jump directly to site navigation menus,
 * forcing them to encounter navigation links unexpectedly while browsing content.
 *
 * Fix strategy:
 * 1. Collects the full element text across single or multi-line diagnostic ranges
 * 2. Reads the existing tag name so replacement tags and action labels are accurate
 * 3. Infers an appropriate aria-label from the element's className to distinguish
 *    between multiple navigation regions on the same page
 * 4. Offers three fix options:
 *    - Convert the element to <nav> (recommended)
 *    - Add role="navigation" while keeping the existing element type
 *    - Convert to <nav> with an inferred aria-label for landmark disambiguation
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
exports.createNavLandmarkActions = createNavLandmarkActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createNavLandmarkActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full element text, handling both single-line and multi-line elements
    let fullDivText = "";
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (i === startLine && i === endLine) {
            fullDivText = lineText.substring(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            fullDivText +=
                lineText.substring(diagnostic.range.start.character) + "\n";
        }
        else if (i === endLine) {
            fullDivText += lineText.substring(0, diagnostic.range.end.character);
        }
        else {
            fullDivText += lineText + "\n";
        }
    }
    const divRange = new vscode.Range(startLine, diagnostic.range.start.character, endLine, diagnostic.range.end.character);
    // Reads the existing tag name so all three actions can substitute it correctly
    const tagMatch = fullDivText.match(/^<([a-z][a-z0-9]*)\b/i);
    const tagName = tagMatch ? tagMatch[1].toLowerCase() : "div";
    // Action 1 - Convert element to <nav> (recommended - most semantically correct fix)
    const convertToNavAction = new vscode.CodeAction(`Convert <${tagName}> to <nav> (recommended)`, vscode.CodeActionKind.QuickFix);
    convertToNavAction.diagnostics = [diagnostic];
    convertToNavAction.isPreferred = true;
    convertToNavAction.edit = new vscode.WorkspaceEdit();
    const newNavText = fullDivText
        .replace(new RegExp(`<${tagName}\\b`, "i"), "<nav")
        .replace(new RegExp(`</${tagName}>`, "i"), "</nav>");
    convertToNavAction.edit.replace(document.uri, divRange, newNavText);
    actions.push(convertToNavAction);
    // Action 2 - Add role="navigation" while keeping the existing element type
    const addRoleAction = new vscode.CodeAction(`Add role="navigation" (keep <${tagName}>)`, vscode.CodeActionKind.QuickFix);
    addRoleAction.diagnostics = [diagnostic];
    addRoleAction.edit = new vscode.WorkspaceEdit();
    const insertPos = (0, utils_1.findAttributeInsertPosition)(fullDivText);
    const newTextRole = fullDivText.slice(0, insertPos) +
        ' role="navigation"' +
        fullDivText.slice(insertPos);
    addRoleAction.edit.replace(document.uri, divRange, newTextRole);
    actions.push(addRoleAction);
    // Action 3 - Convert to <nav> with aria-label inferred from the element's className
    // When multiple <nav> regions exist on a page, each must have a unique aria-label
    // so screen reader users can distinguish between them in landmark navigation
    const classMatch = fullDivText.match(/(?:className|class)\s*=\s*["']([^"']+)["']/i);
    let navLabel = "Main navigation";
    if (classMatch) {
        const className = classMatch[1].toLowerCase();
        if (className.includes("primary") || className.includes("main")) {
            navLabel = "Main navigation";
        }
        else if (className.includes("secondary") || className.includes("sub")) {
            navLabel = "Secondary navigation";
        }
        else if (className.includes("footer")) {
            navLabel = "Footer navigation";
        }
        else if (className.includes("sidebar") || className.includes("side")) {
            navLabel = "Sidebar navigation";
        }
    }
    const convertWithLabelAction = new vscode.CodeAction("Convert to <nav> with aria-label", vscode.CodeActionKind.QuickFix);
    convertWithLabelAction.diagnostics = [diagnostic];
    convertWithLabelAction.edit = new vscode.WorkspaceEdit();
    const newNavWithLabel = fullDivText
        .replace(new RegExp(`<${tagName}\\b`, "i"), `<nav aria-label="${navLabel}"`)
        .replace(new RegExp(`</${tagName}>`, "i"), "</nav>");
    convertWithLabelAction.edit.replace(document.uri, divRange, newNavWithLabel);
    actions.push(convertWithLabelAction);
    return actions;
}
