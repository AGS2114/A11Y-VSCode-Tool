"use strict";
/**
 * Accessibility Fixer - Multiple Main Landmarks
 *
 * Purpose:
 * Provides code actions to fix documents that contain more than one main landmark.
 * A page must have exactly one <main> element or one element with role="main".
 * Multiple main landmarks confuse screen reader landmark navigation, which presents
 * the main landmark as a single unique destination to jump to.
 *
 * Fix strategy:
 * 1. Scans the diagnostic range to detect whether the violation involves a <main>
 *    element, a role="main" attribute, or both
 * 2. Builds a shared line-by-line transform helper so each action applies its
 *    replacement across every affected line in a single WorkspaceEdit
 * 3. Offers up to three fix options depending on what was found in the range:
 *    - Convert <main> to <div> (removes the semantic landmark, recommended)
 *    - Remove the role="main" attribute
 *    - Convert <main> to <section> (preserves a sectioning element without main semantics)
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
exports.createMultipleMainLandmarksActions = createMultipleMainLandmarksActions;
const vscode = __importStar(require("vscode"));
function createMultipleMainLandmarksActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Scans the range to detect which type(s) of main landmark are present so only
    // the relevant fix actions are offered to the user
    let hasMainTag = false;
    let hasRoleMain = false;
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (/<main\b/i.test(lineText) || /<\/main>/i.test(lineText)) {
            hasMainTag = true;
        }
        if (/role\s*=\s*["']main["']/i.test(lineText)) {
            hasRoleMain = true;
        }
    }
    // Builds a WorkspaceEdit that applies a transform function to every line in the
    // diagnostic range, only writing lines that actually changed
    const makeLineByLineAction = (label, transform, isPreferred = false) => {
        const action = new vscode.CodeAction(label, vscode.CodeActionKind.QuickFix);
        action.diagnostics = [diagnostic];
        action.isPreferred = isPreferred;
        action.edit = new vscode.WorkspaceEdit();
        for (let i = startLine; i <= endLine; i++) {
            const lineText = document.lineAt(i).text;
            const newText = transform(lineText);
            if (newText !== lineText) {
                action.edit.replace(document.uri, new vscode.Range(i, 0, i, lineText.length), newText);
            }
        }
        return action;
    };
    // Action 1 - Convert <main> to <div> (recommended - removes the landmark entirely)
    if (hasMainTag) {
        actions.push(makeLineByLineAction("Convert <main> to <div>", (line) => line.replace(/<main\b/i, "<div").replace(/<\/main>/i, "</div>"), true));
    }
    // Action 2 - Remove the role="main" attribute (cleans up excess landmark without
    // changing the element type)
    if (hasRoleMain) {
        actions.push(makeLineByLineAction('Remove role="main"', (line) => line
            .replace(/\s*role\s*=\s*["']main["']/gi, "")
            .replace(/\s{2,}>/g, ">")));
    }
    // Action 3 - Convert <main> to <section> (preserves a sectioning context without
    // the unique-per-page main landmark semantics)
    if (hasMainTag) {
        actions.push(makeLineByLineAction("Convert <main> to <section>", (line) => line.replace(/<main\b/i, "<section").replace(/<\/main>/i, "</section>")));
    }
    return actions;
}
