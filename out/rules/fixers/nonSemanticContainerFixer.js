"use strict";
/**
 * Accessibility Fixer - Non-Semantic Container
 *
 * Purpose:
 * Provides code actions to fix <div> and <span> elements that are used as structural
 * containers but could be replaced with a more meaningful semantic HTML element.
 * Non-semantic containers have no implied meaning for assistive technologies; replacing
 * them with semantic equivalents (<nav>, <section>, <aside>, etc.) provides context
 * that helps screen reader users understand the page structure.
 *
 * Fix strategy:
 * 1. Collects the full element text across single or multi-line diagnostic ranges
 * 2. Extracts the inner content and className to support element and role suggestion
 * 3. Derives a suggested semantic element from the diagnostic message first, falling
 *    back to the suggestSemanticElement utility if the message contains no suggestion
 * 4. Counts <a> links inside the element to determine whether a navigation role is appropriate
 * 5. Offers two fix options:
 *    - Convert the element to the suggested semantic tag (recommended)
 *    - Add an appropriate ARIA role to the existing element (only when a role matches
 *      the element's className pattern and the element has no existing role)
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
exports.createSemanticHtmlActions = createSemanticHtmlActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createSemanticHtmlActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full element text, handling both single-line and multi-line elements
    let fullDivText = "";
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (i === startLine && i === endLine) {
            fullDivText = lineText.slice(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            fullDivText += lineText.slice(diagnostic.range.start.character);
            fullDivText += "\n";
        }
        else if (i === endLine) {
            fullDivText += lineText.slice(0, diagnostic.range.end.character);
        }
        else {
            fullDivText += lineText + "\n";
        }
    }
    const divRange = new vscode.Range(startLine, diagnostic.range.start.character, endLine, diagnostic.range.end.character);
    const elementMatch = fullDivText.match(/<(div|span)\b/i);
    if (!elementMatch)
        return actions;
    const elementType = elementMatch[1].toLowerCase();
    // Extracts the full opening tag using a regex that handles JSX expressions ({...})
    // and quoted attribute values so the tag boundary is found correctly
    const openTagRegex = new RegExp(`<${elementType}(?:[^>"'{}]|"[^"]*"|'[^']*'|\\{[^}]*\\})*>`, "i");
    const openTagMatch = openTagRegex.exec(fullDivText);
    const openTagEnd = openTagMatch
        ? openTagMatch.index + openTagMatch[0].length
        : -1;
    const closeTagStr = `</${elementType}>`;
    const lastCloseIdx = fullDivText.lastIndexOf(closeTagStr);
    // Extracts the inner content between the opening and closing tags for semantic
    // element suggestion - uses the last closing tag index to avoid matching nested elements
    const innerContent = openTagEnd !== -1 && lastCloseIdx > openTagEnd
        ? fullDivText.substring(openTagEnd, lastCloseIdx)
        : "";
    const classMatch = fullDivText.match(/(?:className|class)\s*=\s*["']([^"']+)["']/i);
    const className = classMatch ? classMatch[1] : "";
    const linkCount = (fullDivText.match(/<a\b/gi) || []).length;
    // Reads the suggested element from the diagnostic message first so checker-provided
    // hints take priority over the utility's heuristics
    let suggestedElement = null;
    const suggestionMatch = diagnostic.message.match(/Suggested:\s*<([^>\s]+)/i);
    if (suggestionMatch) {
        suggestedElement = suggestionMatch[1];
    }
    else {
        suggestedElement = (0, utils_1.suggestSemanticElement)(className, innerContent, linkCount);
    }
    // Action 1 - Convert to the suggested semantic element (recommended)
    // Replaces only the last closing tag to avoid corrupting any nested same-type elements
    if (suggestedElement) {
        const convertAction = new vscode.CodeAction(`Convert <${elementType}> to <${suggestedElement}>`, vscode.CodeActionKind.QuickFix);
        convertAction.diagnostics = [diagnostic];
        convertAction.isPreferred = true;
        convertAction.edit = new vscode.WorkspaceEdit();
        let newText = fullDivText.replace(new RegExp(`<${elementType}\\b`, "i"), `<${suggestedElement}`);
        const lastClose = newText.lastIndexOf(closeTagStr);
        if (lastClose !== -1) {
            newText =
                newText.slice(0, lastClose) +
                    `</${suggestedElement}>` +
                    newText.slice(lastClose + closeTagStr.length);
        }
        convertAction.edit.replace(document.uri, divRange, newText);
        actions.push(convertAction);
    }
    // Action 2 - Add an ARIA role to the existing element instead of renaming it
    // Only offered when the className strongly signals a specific landmark role and
    // the element does not already have a role attribute
    const roles = ["navigation", "main", "complementary", "contentinfo"];
    for (const role of roles) {
        const shouldSuggest = (role === "navigation" && linkCount >= 2) ||
            (role === "main" && /\b(main|primary|content)\b/i.test(className)) ||
            (role === "complementary" && /\b(aside|sidebar)\b/i.test(className)) ||
            (role === "contentinfo" && /\b(footer)\b/i.test(className));
        if (!shouldSuggest)
            continue;
        const openTagFullMatch = openTagRegex.exec(fullDivText);
        if (!openTagFullMatch)
            break;
        const openTagFull = openTagFullMatch[0];
        // Skips the role action if the element already has a role to avoid duplicates
        if (/\brole\s*=/.test(openTagFull))
            break;
        const roleAction = new vscode.CodeAction(`Add role="${role}" to <${elementType}>`, vscode.CodeActionKind.QuickFix);
        roleAction.diagnostics = [diagnostic];
        roleAction.edit = new vscode.WorkspaceEdit();
        const newOpenTag = openTagFull.replace(/>$/, ` role="${role}">`);
        const newTextRole = fullDivText.replace(openTagFull, newOpenTag);
        roleAction.edit.replace(document.uri, divRange, newTextRole);
        actions.push(roleAction);
        break;
    }
    return actions;
}
