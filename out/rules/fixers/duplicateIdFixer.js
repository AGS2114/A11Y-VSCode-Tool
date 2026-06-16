"use strict";
/**
 * Accessibility Fixer - Duplicate ID
 *
 * Purpose:
 * Provides a code action to fix elements that share an ID with another element in the
 * same document. Duplicate IDs break ARIA relationships (aria-labelledby, aria-describedby),
 * cause unpredictable behaviour with assistive technologies, and are invalid HTML.
 *
 * Fix strategy:
 * 1. Extracts the duplicate ID value from the flagged line
 * 2. Scans the full document text to build a set of all existing IDs
 * 3. Generates a new unique ID based on the original, avoiding any existing values
 * 4. Replaces the duplicate ID on the flagged line with the newly generated unique ID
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
exports.createUniqueIdAction = createUniqueIdAction;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createUniqueIdAction(document, diagnostic) {
    const line = document.lineAt(diagnostic.range.start.line);
    const lineText = line.text;
    // Extracts the duplicate ID value from the flagged line so we know what to replace
    const idMatch = lineText.match(/id\s*=\s*["']([^"']+)["']/);
    if (!idMatch) {
        // Returns a disabled action if no ID can be extracted, surfacing the failure to the user
        const action = new vscode.CodeAction("Could not find ID to fix", vscode.CodeActionKind.QuickFix);
        action.diagnostics = [diagnostic];
        action.disabled = { reason: "Could not extract ID from this line" };
        return action;
    }
    const duplicateId = idMatch[1];
    // Scans the entire document to collect all existing IDs so the generated
    // replacement is guaranteed to be unique within this file
    const existingIds = new Set();
    const fullText = document.getText();
    const idPattern = /id\s*=\s*["']([^"']+)["']/g;
    let match;
    while ((match = idPattern.exec(fullText)) !== null) {
        existingIds.add(match[1]);
    }
    // Derives a new unique ID from the original, appending a suffix until no conflict exists
    const newId = (0, utils_1.generateUniqueId)(duplicateId, existingIds);
    // Action 1 - Replace the duplicate ID with the newly generated unique value
    const action = new vscode.CodeAction(`Change ID to "${newId}"`, vscode.CodeActionKind.QuickFix);
    action.diagnostics = [diagnostic];
    action.isPreferred = true;
    action.edit = new vscode.WorkspaceEdit();
    const newLineText = lineText.replace(/id\s*=\s*["']([^"']+)["']/, `id="${newId}"`);
    action.edit.replace(document.uri, line.range, newLineText);
    return action;
}
