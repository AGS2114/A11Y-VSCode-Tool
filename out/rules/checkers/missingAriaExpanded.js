"use strict";
/**
 * Accessibility Checker - Missing aria-expanded
 *
 * Purpose:
 * Detects <button> or <a> elements that appear to control expandable content
 * (based on keywords in their text content) but are missing the `aria-expanded` attribute
 *
 * Detection strategy:
 * 1. Finds <button> or <a> tags in the line
 * 2. Collects full tag content including multi-line elements
 * 3. Extracts inner text and strips nested tags/expressions
 * 4. Checks for keywords indicating expandable/collapsible behaviour
 * 5. Flags elements missing `aria-expanded`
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
exports.checkMissingAriaExpanded = checkMissingAriaExpanded;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingAriaExpanded(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    // Search for <button> or <a> elements
    let match;
    while ((match = patterns_1.ElementPatterns.BUTTON_OR_ANCHOR.exec(line)) !== null) {
        const elementType = match[1].toLowerCase();
        const elementStartLine = lineIndex;
        const elementStartCol = match.index;
        // Extract full opening tag
        const openingTag = patterns_1.TagParser.extractOpeningTag(lines, elementStartLine, elementStartCol);
        if (!openingTag.found || patterns_1.TagParser.isSelfClosing(openingTag.tag))
            continue;
        // Find closing tag
        const closingPattern = new RegExp(`</${elementType}>`, "i");
        const closing = patterns_1.TagParser.findClosingTagDetailed(lines, openingTag.endLine, closingPattern, 20);
        if (!closing.found)
            continue;
        // Collect inner content
        let content = "";
        for (let i = openingTag.endLine; i <= closing.line; i++) {
            const currentLine = lines[i];
            if (i === openingTag.endLine && i === closing.line) {
                const endIdx = currentLine.indexOf(`</${elementType}>`);
                content += currentLine.substring(openingTag.endCol, endIdx);
            }
            else if (i === openingTag.endLine) {
                content += currentLine.substring(openingTag.endCol);
            }
            else if (i === closing.line) {
                const endIdx = currentLine.indexOf(`</${elementType}>`);
                content += currentLine.substring(0, endIdx);
            }
            else {
                content += currentLine;
            }
        }
        const textContent = patterns_1.TagParser.stripTagsAndExpressions(content);
        // Check if element seems expandable and lacks aria-expanded
        if (patterns_1.ContentPatterns.EXPANDABLE_KEYWORDS.test(textContent)) {
            const hasAriaExpanded = patterns_1.AttributePatterns.ARIA_EXPANDED.test(openingTag.tag);
            if (!hasAriaExpanded) {
                const item = diagnosticsMessages_1.diagnosticsMessages["missingAriaExpanded"];
                const range = new vscode.Range(elementStartLine, elementStartCol, closing.line, closing.col);
                const severity = options.severityOverrides?.["missingAriaExpanded"] ??
                    (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingAriaExpanded"].severity);
                const diagnostic = new vscode.Diagnostic(range, item.message, severity);
                diagnostic.source = "A11y Assistant";
                diagnostic.code = item.criterion;
                if (severity === vscode.DiagnosticSeverity.Error) {
                    diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
                }
                diagnostics.push(diagnostic);
            }
        }
    }
    return diagnostics;
}
