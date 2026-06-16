"use strict";
/**
 * Accessibility Checker - Missing Link Text
 *
 * Purpose:
 * Ensures that <a> elements contain accessible text content, or have
 * alternative labels via aria-label, aria-labelledby, or title attributes
 *
 * Detection strategy:
 * 1. Detect anchor tags on the current line using a regex pattern
 * 2. Collect the full anchor content up to the closing </a> tag
 * 3. Check for aria-label, aria-labelledby, or title attributes within the anchor
 * 4. If no accessible text or label is found, create a diagnostic warning about missing link text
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
exports.checkMissingLinkText = checkMissingLinkText;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingLinkText(lines, lineIndex, options) {
    const diagnostics = [];
    if (!patterns_1.ElementPatterns.ANCHOR.test(lines[lineIndex]))
        return diagnostics;
    const linkStartLine = lineIndex;
    const linkStartCol = lines[lineIndex].search(patterns_1.ElementPatterns.ANCHOR);
    let linkEndLine = lineIndex;
    let collectedText = "";
    let foundClosingTag = false;
    // Collect anchor content up to closing </a>
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        collectedText += line + "\n";
        if (patterns_1.ElementPatterns.ANCHOR_CLOSE.test(line)) {
            linkEndLine = i;
            foundClosingTag = true;
            break;
        }
    }
    if (!foundClosingTag)
        return diagnostics;
    // Check for accessible labeling attributes
    const hasAriaLabel = patterns_1.AriaPatterns.HAS_ARIA_LABEL.test(collectedText);
    const hasAriaLabelledBy = patterns_1.AriaPatterns.HAS_ARIA_LABELLEDBY.test(collectedText);
    const hasTitle = patterns_1.AttributePatterns.TITLE_ATTRIBUTE.test(collectedText);
    if (hasAriaLabel || hasAriaLabelledBy || hasTitle)
        return diagnostics;
    // Extract inner content of anchor
    const contentMatch = collectedText.match(/<a\b[^>]*>([\s\S]*?)<\/a>/i);
    if (!contentMatch)
        return diagnostics;
    const innerContent = contentMatch[1];
    const strippedContent = patterns_1.TagParser.stripTagsAndExpressions(innerContent);
    if (strippedContent.length === 0) {
        const lastLine = lines[linkEndLine];
        const closingTagIndex = lastLine.indexOf("</a>");
        const linkEndCol = closingTagIndex !== -1 ? closingTagIndex + 4 : lastLine.length;
        const range = new vscode.Range(linkStartLine, linkStartCol, linkEndLine, linkEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingLinkText"];
        const severity = options.severityOverrides?.["missingLinkText"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingLinkText"].severity);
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
