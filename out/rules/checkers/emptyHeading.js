"use strict";
/**
 * Accessibility Checker - Empty heading
 *
 * Purpose:
 * Detects heading elements (<h1>–<h6>) that do not contain any accessible content.
 * An empty heading is inaccessible to screen readers and violates WCAG 2.1 Success
 * Criterion 1.3.1, as headings are critical for content structure and navigation
 *
 * Detection strategy:
 * 1. Scans each line for heading tags using ElementPatterns.HEADING
 * 2. Extracts the full opening tag using TagParser.extractOpeningTag to handle multi-line tags
 * 3. Checks for self-closing headings and marks them as empty if found
 * 4. Searches for the corresponding closing heading tag up to 20 lines ahead
 * 5. Collects all inner content between the opening and closing tag, accounting for multi-line headings
 * 6. Strips inner tags and JSX expressions to determine visible text content
 * 7. Checks for accessible labeling: aria-label or aria-labelledby on the heading
 * 8. If no visible or labeled content exists, creates and returns a VSCode Diagnostic for the heading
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
exports.checkEmptyHeading = checkEmptyHeading;
const vscode = __importStar(require("vscode"));
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkEmptyHeading(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    let match;
    // Scan for heading tags in this line
    while ((match = patterns_1.ElementPatterns.HEADING.exec(line)) !== null) {
        const headingLevel = match[1].toLowerCase();
        const headingStartLine = lineIndex;
        const headingStartCol = match.index;
        const openingTag = patterns_1.TagParser.extractOpeningTag(lines, headingStartLine, headingStartCol);
        if (!openingTag.found)
            continue;
        // Self-closing heading tags are considered empty
        if (patterns_1.TagParser.isSelfClosing(openingTag.tag)) {
            const diagnostic = (0, utils_1.createDiagnostic)("emptyHeading", headingStartLine, headingStartCol, openingTag.endCol, options);
            diagnostic.range = new vscode.Range(headingStartLine, headingStartCol, openingTag.endLine, openingTag.endCol);
            diagnostics.push(diagnostic);
            continue;
        }
        // Find the corresponding closing tag
        const closingPattern = new RegExp(`</${headingLevel}>`, "i");
        const closing = patterns_1.TagParser.findClosingTagDetailed(lines, openingTag.endLine, closingPattern, 20);
        if (!closing.found)
            continue;
        // Collect all content between opening and closing tag
        let content = "";
        for (let i = openingTag.endLine; i <= closing.line; i++) {
            const currentLine = lines[i];
            if (i === openingTag.endLine && i === closing.line) {
                const endIdx = currentLine.indexOf(`</${headingLevel}>`);
                content += currentLine.substring(openingTag.endCol, endIdx);
            }
            else if (i === openingTag.endLine) {
                content += currentLine.substring(openingTag.endCol);
            }
            else if (i === closing.line) {
                const endIdx = currentLine.indexOf(`</${headingLevel}>`);
                content += currentLine.substring(0, endIdx);
            }
            else {
                content += currentLine;
            }
        }
        // Check for accessible labeling attributes
        const hasAriaLabel = patterns_1.AriaPatterns.HAS_ARIA_LABEL_WITH_VALUE.test(openingTag.tag);
        const hasAriaLabelledBy = patterns_1.AriaPatterns.HAS_ARIA_LABELLEDBY_WITH_VALUE.test(openingTag.tag);
        // Remove tags/JSX and check if visible text exists
        const textContent = patterns_1.TagParser.stripTagsAndExpressions(content);
        const hasTextContent = textContent.length > 0;
        // Report as empty if no visible or labeled content
        if (!hasTextContent && !hasAriaLabel && !hasAriaLabelledBy) {
            const diagnostic = (0, utils_1.createDiagnostic)("emptyHeading", headingStartLine, headingStartCol, closing.col, options);
            diagnostic.range = new vscode.Range(headingStartLine, headingStartCol, closing.line, closing.col);
            diagnostics.push(diagnostic);
        }
    }
    return diagnostics;
}
