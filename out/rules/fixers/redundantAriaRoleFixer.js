"use strict";
/**
 * Accessibility Fixer - Redundant ARIA Role
 *
 * Purpose:
 * Provides a code action to remove role attributes that duplicate the implicit ARIA
 * role of their host element (e.g. role="button" on a <button>, role="navigation"
 * on a <nav>). Redundant roles add noise to the accessibility tree without providing
 * any additional information to assistive technologies.
 *
 * Fix strategy:
 * 1. Scans forward from the flagged line, searching for the first line that contains
 *    a role attribute in either HTML ("value") or JSX ({value}) syntax
 * 2. Removes the role attribute and cleans up any whitespace left immediately before
 *    the closing > or /> to keep the tag well-formed
 * 3. If the removal leaves a line containing only whitespace, deletes the line entirely
 *    rather than leaving a blank line in the source
 * 4. Stops scanning when the role is found or when a standalone closing > or /> is
 *    encountered, to avoid walking past the opening tag into the element's children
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
exports.createRemoveRedundantRoleAction = createRemoveRedundantRoleAction;
const vscode = __importStar(require("vscode"));
function createRemoveRedundantRoleAction(document, diagnostic) {
    const action = new vscode.CodeAction("Remove redundant role attribute", vscode.CodeActionKind.QuickFix);
    action.diagnostics = [diagnostic];
    action.isPreferred = true;
    action.edit = new vscode.WorkspaceEdit();
    const startLine = diagnostic.range.start.line;
    // Matches the full role attribute in both HTML-style ("value") and JSX-style ({value}) syntax
    const rolePattern = /\s*role\s*=\s*(?:["'][^"']*["']|\{[^}]*\})/gi;
    for (let i = startLine; i < document.lineCount; i++) {
        const lineObj = document.lineAt(i);
        const lineText = lineObj.text;
        if (rolePattern.test(lineText)) {
            // Resets lastIndex after the test() call so the subsequent replace() starts from 0
            rolePattern.lastIndex = 0;
            let newLineText = lineText.replace(rolePattern, "");
            // Cleans up any whitespace that was left immediately before > or /> so the
            // opening tag remains well-formed after the attribute is removed
            newLineText = newLineText.replace(/\s+>/g, ">").replace(/\s+\/>/g, "/>");
            if (newLineText.trim() === "") {
                // Deletes the entire line (including its newline) when only whitespace remains
                const fullLineRange = new vscode.Range(i, 0, i + 1, 0);
                action.edit.delete(document.uri, fullLineRange);
            }
            else {
                action.edit.replace(document.uri, lineObj.range, newLineText);
            }
            break;
        }
        // Stops scanning when a standalone closing > or /> is encountered so we never
        // walk past the opening tag and into the element's children
        if (lineText.trim() === ">" || lineText.trim() === "/>") {
            break;
        }
    }
    return action;
}
