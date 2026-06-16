"use strict";
/**
 * Accessibility Fixer - Missing Table Headers
 *
 * Purpose:
 * Provides code actions to fix <table> elements that lack proper column headers.
 * Tables without <th scope="col"> headers cannot be understood by screen readers,
 * which rely on header cells to announce the context of each data cell as users
 * navigate through the table row by row.
 *
 * Fix strategy:
 * 1. Scans the diagnostic range to locate and parse the first <tr>, counting <td>
 *    cells and extracting their text content to use as header labels
 * 2. Checks for existing <th> elements and whether they are missing a scope attribute
 * 3. Locates the <table> opening tag line so new <thead> content can be inserted
 *    immediately after it at the correct indentation level
 * 4. Offers up to four fix options depending on what the table already contains:
 *    - Insert a new <thead> block with the correct number of labelled header columns
 *    - Wrap the existing first <tr> in <thead> and convert its <td> cells to <th scope="col">
 *    - Add scope="col" to existing <th> elements that are missing it
 *    - Convert the first row's <td> cells to <th scope="col"> in-place (no <thead> wrapper)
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
exports.createTableHeaderActions = createTableHeaderActions;
const vscode = __importStar(require("vscode"));
function createTableHeaderActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Parses the first <tr> within the diagnostic range to determine the column count
    // and extract cell text content for use as suggested header labels
    let firstRowCellCount = 0;
    let firstRowCellContents = [];
    let inFirstRow = false;
    let firstRowStartLine = -1;
    let firstRowEndLine = -1;
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (!inFirstRow && /<tr\b/i.test(lineText)) {
            inFirstRow = true;
            firstRowStartLine = i;
        }
        if (inFirstRow) {
            // Extracts complete <td>...</td> cells on a single line
            const cellMatches = lineText.match(/<td[^>]*>(.*?)<\/td>/gi) || [];
            cellMatches.forEach((cell) => {
                const content = cell.replace(/<[^>]+>/g, "").trim();
                firstRowCellContents.push(content || `Column ${firstRowCellCount + 1}`);
                firstRowCellCount++;
            });
            // Counts opening <td> tags that span multiple lines (content not on same line)
            if (/<td\b/i.test(lineText) && !/<\/td>/i.test(lineText)) {
                firstRowCellCount++;
                firstRowCellContents.push(`Column ${firstRowCellCount}`);
            }
            if (/<\/tr>/i.test(lineText)) {
                firstRowEndLine = i;
                break;
            }
        }
    }
    // Falls back to a three-column default if no cells could be parsed
    if (firstRowCellCount === 0) {
        firstRowCellCount = 3;
        firstRowCellContents = ["Column 1", "Column 2", "Column 3"];
    }
    // Scans for existing <th> elements to determine whether scope attributes are missing,
    // which controls whether the "add scope" action is offered
    let hasThWithoutScope = false;
    let hasThWithScope = false;
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (/<th\b/i.test(lineText)) {
            if (/scope\s*=/i.test(lineText)) {
                hasThWithScope = true;
            }
            else {
                hasThWithoutScope = true;
            }
        }
    }
    // Builds indentation strings relative to the <table> element's own indentation level
    const tableLineText = document.lineAt(startLine).text;
    const indentMatch = tableLineText.match(/^(\s*)/);
    const baseIndent = indentMatch ? indentMatch[1] : "";
    const i1 = baseIndent + "  ";
    const i2 = baseIndent + "    ";
    const i3 = baseIndent + "      ";
    // Locates the line where the <table> opening tag closes so the <thead> block
    // can be inserted immediately after it
    let tableTagCloseLine = -1;
    for (let i = startLine; i <= Math.min(endLine, document.lineCount - 1); i++) {
        const text = document.lineAt(i).text;
        if (i === startLine && /<table[^>]*>/i.test(text)) {
            tableTagCloseLine = i;
            break;
        }
        if (i > startLine && /^\s*>/.test(text)) {
            tableTagCloseLine = i;
            break;
        }
    }
    // Action 1 - Insert a new <thead> block with the correct number of columns
    // Uses cell content from the first <tr> as label suggestions where available
    if (tableTagCloseLine !== -1) {
        const thCells = firstRowCellContents
            .map((label) => `${i3}<th scope="col">${label}</th>`)
            .join("\n");
        const theadBlock = `\n${i1}<thead>\n` +
            `${i2}<tr>\n` +
            `${thCells}\n` +
            `${i2}</tr>\n` +
            `${i1}</thead>`;
        const addTheadAction = new vscode.CodeAction(`Add <thead> with ${firstRowCellCount} header column${firstRowCellCount !== 1 ? "s" : ""}`, vscode.CodeActionKind.QuickFix);
        addTheadAction.diagnostics = [diagnostic];
        addTheadAction.isPreferred = true;
        addTheadAction.edit = new vscode.WorkspaceEdit();
        // Inserts at the end of the <table> opening tag line so the <thead> follows immediately
        const closeLine = document.lineAt(tableTagCloseLine);
        const insertPos = new vscode.Position(tableTagCloseLine, closeLine.text.length);
        addTheadAction.edit.insert(document.uri, insertPos, theadBlock);
        actions.push(addTheadAction);
    }
    // Action 2 - Wrap the existing first <tr> in <thead> and promote its cells to <th scope="col">
    // Preferred when the first row already contains the column labels as <td> cells
    if (firstRowStartLine !== -1 && firstRowEndLine !== -1) {
        const wrapAction = new vscode.CodeAction('Wrap first row in <thead> and convert cells to <th scope="col">', vscode.CodeActionKind.QuickFix);
        wrapAction.diagnostics = [diagnostic];
        wrapAction.edit = new vscode.WorkspaceEdit();
        // Inserts </thead> after the closing </tr> and <thead> before the opening <tr>
        const trCloseLine = document.lineAt(firstRowEndLine);
        wrapAction.edit.insert(document.uri, new vscode.Position(firstRowEndLine, trCloseLine.text.length), `\n${i1}</thead>`);
        wrapAction.edit.insert(document.uri, new vscode.Position(firstRowStartLine, 0), `${i1}<thead>\n`);
        // Converts all <td> / </td> occurrences within the first row to <th scope="col"> / </th>
        for (let i = firstRowStartLine; i <= firstRowEndLine; i++) {
            const lineText = document.lineAt(i).text;
            if (/<td\b/i.test(lineText) || /<\/td>/i.test(lineText)) {
                const newText = lineText
                    .replace(/<td\b/gi, '<th scope="col"')
                    .replace(/<\/td>/gi, "</th>");
                wrapAction.edit.replace(document.uri, new vscode.Range(i, 0, i, lineText.length), newText);
            }
        }
        actions.push(wrapAction);
    }
    // Action 3 - Add scope="col" to existing <th> elements that are missing it
    // Only offered when at least one <th> without scope was found in the range
    if (hasThWithoutScope) {
        const addScopeAction = new vscode.CodeAction('Add scope="col" to existing <th> elements', vscode.CodeActionKind.QuickFix);
        addScopeAction.diagnostics = [diagnostic];
        addScopeAction.edit = new vscode.WorkspaceEdit();
        for (let i = startLine; i <= endLine; i++) {
            const lineText = document.lineAt(i).text;
            if (/<th\b/i.test(lineText) && !/scope\s*=/i.test(lineText)) {
                const newText = lineText.replace(/<th\b/gi, '<th scope="col"');
                addScopeAction.edit.replace(document.uri, new vscode.Range(i, 0, i, lineText.length), newText);
            }
        }
        actions.push(addScopeAction);
    }
    // Action 4 - Convert first row <td> cells to <th scope="col"> without adding a <thead> wrapper
    // Useful when the table structure intentionally omits <thead> but headers are still needed
    let inFirstRowConvert = false;
    let firstRowConvertDone = false;
    let convertedAny = false;
    const convertFirstRowAction = new vscode.CodeAction('Convert first row <td> cells to <th scope="col"> headers', vscode.CodeActionKind.QuickFix);
    convertFirstRowAction.diagnostics = [diagnostic];
    convertFirstRowAction.edit = new vscode.WorkspaceEdit();
    for (let i = startLine; i <= endLine && !firstRowConvertDone; i++) {
        const lineText = document.lineAt(i).text;
        if (!inFirstRowConvert && /<tr\b/i.test(lineText)) {
            inFirstRowConvert = true;
        }
        if (inFirstRowConvert) {
            if (/<td\b/i.test(lineText) || /<\/td>/i.test(lineText)) {
                const newText = lineText
                    .replace(/<td\b/gi, '<th scope="col"')
                    .replace(/<\/td>/gi, "</th>");
                convertFirstRowAction.edit.replace(document.uri, new vscode.Range(i, 0, i, lineText.length), newText);
                convertedAny = true;
            }
            if (/<\/tr>/i.test(lineText)) {
                firstRowConvertDone = true;
            }
        }
    }
    // Only pushes the convert action if at least one <td> replacement was made
    if (convertedAny) {
        actions.push(convertFirstRowAction);
    }
    return actions;
}
