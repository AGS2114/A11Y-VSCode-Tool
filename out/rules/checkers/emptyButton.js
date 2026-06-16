"use strict";
/**
 * Accessibility Checker - Empty button
 *
 * Purpose:
 * Detects <button> elements that do not contain accessible content. A button
 * without text or accessible labeling (aria-label, aria-labelledby, title) is
 * invisible to assistive technologies and violates WCAG 2.1 Success Criterion 4.1.2
 *
 * Detection strategy:
 * 1. Scans each line for <button> opening tags using ElementPatterns.BUTTON
 * 2. Collects the full button content up to the closing </button> tag (or up to 50 lines to avoid runaway scanning)
 * 3. Checks for accessible labeling attributes: aria-label, aria-labelledby, or title
 * 4. Locates the actual opening and closing tag positions while accounting for JS/TSX expressions
 * 5. Strips inner HTML/JSX tags and normalises text to determine if any visible content exists
 * 6. If no visible or labeled content exists, creates and returns a VSCode Diagnostic for the button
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
exports.checkEmptyButton = checkEmptyButton;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkEmptyButton(lines, lineIndex, options) {
    const diagnostics = [];
    // Only proceed if this line contains a <button> tag
    if (!patterns_1.ElementPatterns.BUTTON.test(lines[lineIndex]))
        return diagnostics;
    const btnStartLine = lineIndex;
    const btnStartCol = lines[lineIndex].search(patterns_1.ElementPatterns.BUTTON);
    let btnEndLine = lineIndex;
    let collectedText = "";
    let foundClosingTag = false;
    // Collect lines for this button up to the closing </button> tag
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        collectedText += line + "\n";
        if (patterns_1.ElementPatterns.BUTTON_CLOSE.test(line)) {
            btnEndLine = i;
            foundClosingTag = true;
            break;
        }
    }
    if (!foundClosingTag)
        return diagnostics;
    // Check for explicit accessible labeling
    const hasAriaLabel = patterns_1.AriaPatterns.HAS_ARIA_LABEL.test(collectedText);
    const hasAriaLabelledBy = patterns_1.AriaPatterns.HAS_ARIA_LABELLEDBY.test(collectedText);
    const hasTitle = patterns_1.AttributePatterns.TITLE_ATTRIBUTE.test(collectedText);
    if (hasAriaLabel || hasAriaLabelledBy || hasTitle) {
        return diagnostics;
    }
    // Determine the opening tag end, skipping any string or JSX expressions
    const openingTagStart = collectedText.search(patterns_1.ElementPatterns.BUTTON);
    if (openingTagStart === -1)
        return diagnostics;
    let depth = 0;
    let inString = false;
    let stringChar = "";
    let openingTagEnd = -1;
    for (let i = openingTagStart + 7; i < collectedText.length; i++) {
        const char = collectedText[i];
        if ((char === '"' || char === "'" || char === "`") &&
            collectedText[i - 1] !== "\\") {
            if (!inString) {
                inString = true;
                stringChar = char;
            }
            else if (char === stringChar) {
                inString = false;
            }
            continue;
        }
        if (inString)
            continue;
        if (char === "{")
            depth++;
        else if (char === "}")
            depth--;
        else if (char === ">" && depth === 0) {
            openingTagEnd = i;
            break;
        }
    }
    if (openingTagEnd === -1)
        return diagnostics;
    // Locates closing tag and extract inner content
    const closingTagStart = collectedText.toLowerCase().indexOf("</button>");
    if (closingTagStart === -1)
        return diagnostics;
    const innerContent = collectedText.slice(openingTagEnd + 1, closingTagStart);
    const visibleText = (0, utils_1.stripTagsAndNormalise)(innerContent);
    // Create diagnostic if button has no visible or accessible content
    if (visibleText.length === 0) {
        const lastLine = lines[btnEndLine];
        const closingTagIndex = lastLine.indexOf("</button>");
        const btnEndCol = closingTagIndex !== -1 ? closingTagIndex + 9 : lastLine.length;
        const range = new vscode.Range(btnStartLine, btnStartCol, btnEndLine, btnEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["emptyButton"];
        const severity = options.severityOverrides?.["emptyButton"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["emptyButton"].severity);
        const diagnostic = new vscode.Diagnostic(range, item.message, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        if (severity === vscode.DiagnosticSeverity.Error) {
            diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
        }
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
