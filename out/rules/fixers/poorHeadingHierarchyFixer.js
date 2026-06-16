"use strict";
/**
 * Accessibility Fixer - Poor Heading Hierarchy
 *
 * Purpose:
 * Provides code actions to fix heading elements whose level breaks the document
 * outline (e.g. jumping from <h2> to <h4>, or using <h1> more than once). Screen
 * readers expose heading levels as navigational landmarks, so an inconsistent
 * hierarchy disorients users who rely on headings to understand page structure.
 *
 * Fix strategy:
 * 1. Reads the current heading level from the flagged line
 * 2. Parses the diagnostic message for an explicit suggested level, which takes
 *    priority as Action 1 and is marked as preferred
 * 3. Builds a makeAction helper that handles both single-line and multi-line headings,
 *    collecting the full range when the diagnostic spans multiple lines and replacing
 *    both the opening and closing tags in one WorkspaceEdit operation
 * 4. Offers the full set of valid lower-level alternatives so the user always has
 *    complete control, avoiding duplicate actions via an addedLevels set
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
exports.createHeadingHierarchyActions = createHeadingHierarchyActions;
const vscode = __importStar(require("vscode"));
function createHeadingHierarchyActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const line = document.lineAt(startLine);
    const lineText = line.text;
    const headingMatch = lineText.match(/<h([1-6])\b/i);
    if (!headingMatch)
        return actions;
    const currentLevel = parseInt(headingMatch[1]);
    const message = diagnostic.message;
    // Parses the diagnostic message for an explicit suggested level so the checker's
    // recommendation takes priority over the generic one-level-up fallback
    let suggestedLevel = null;
    if (message.includes("should be")) {
        const levelMatch = message.match(/should be h([1-6])/i);
        if (levelMatch) {
            suggestedLevel = parseInt(levelMatch[1]);
        }
    }
    const oneLevelUp = Math.max(1, currentLevel - 1);
    // Builds a code action that replaces the heading level in both the opening and
    // closing tags. For multi-line headings, collects all lines in the diagnostic range
    // into a single string before applying the substitution so both tags are updated
    // in one WorkspaceEdit call, avoiding partial replacements
    function makeAction(targetLevel, label, isPreferred = false) {
        const a = new vscode.CodeAction(label, vscode.CodeActionKind.QuickFix);
        a.diagnostics = [diagnostic];
        a.isPreferred = isPreferred;
        a.edit = new vscode.WorkspaceEdit();
        const endLine = diagnostic.range.end.line;
        const isMultiLine = endLine !== startLine;
        if (isMultiLine) {
            // Collects all lines in the diagnostic range to update both opening and closing
            // tags when the heading element spans more than one line
            const rangeLines = [];
            for (let i = startLine; i <= endLine; i++) {
                rangeLines.push(document.lineAt(i).text);
            }
            const fullText = rangeLines.join("\n");
            const newFullText = fullText
                .replace(new RegExp(`<h${currentLevel}\\b`, "gi"), `<h${targetLevel}`)
                .replace(new RegExp(`</h${currentLevel}>`, "gi"), `</h${targetLevel}>`);
            const fullRange = new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).text.length);
            a.edit.replace(document.uri, fullRange, newFullText);
        }
        else {
            // Single-line: replaces both opening and closing tags directly on the one line
            const newLineText = lineText
                .replace(new RegExp(`<h${currentLevel}\\b`, "gi"), `<h${targetLevel}`)
                .replace(new RegExp(`</h${currentLevel}>`, "gi"), `</h${targetLevel}>`);
            a.edit.replace(document.uri, line.range, newLineText);
        }
        return a;
    }
    // Tracks which levels have already been added so no duplicate actions are produced
    const addedLevels = new Set();
    // Action 1 - Diagnostics-suggested level (highest priority, marked as preferred)
    if (suggestedLevel !== null && suggestedLevel !== currentLevel) {
        actions.push(makeAction(suggestedLevel, `Change <h${currentLevel}> to <h${suggestedLevel}> (suggested)`, true));
        addedLevels.add(suggestedLevel);
    }
    // Action 2 - One level up, preferred only when no suggested level was provided
    if (currentLevel > 1 && !addedLevels.has(oneLevelUp)) {
        const isPreferred = addedLevels.size === 0;
        actions.push(makeAction(oneLevelUp, `Change <h${currentLevel}> to <h${oneLevelUp}>`, isPreferred));
        addedLevels.add(oneLevelUp);
    }
    // Action 3 - Jump to h1 when the message hints at a missing top-level heading
    // or the heading is deep enough (h4+) that resetting to h1 is genuinely useful
    if (currentLevel !== 1 &&
        !addedLevels.has(1) &&
        (message.includes("should start with") || currentLevel >= 4)) {
        actions.push(makeAction(1, `Change <h${currentLevel}> to <h1> (main heading)`));
        addedLevels.add(1);
    }
    // Action 4 onwards - Offer every remaining intermediate level so the user has the
    // full range of valid alternatives without being locked into the suggested choice
    for (let level = currentLevel - 1; level >= 1; level--) {
        if (!addedLevels.has(level)) {
            actions.push(makeAction(level, `Change <h${currentLevel}> to <h${level}>`));
            addedLevels.add(level);
        }
    }
    return actions;
}
