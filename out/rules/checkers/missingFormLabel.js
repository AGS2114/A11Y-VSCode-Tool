"use strict";
/**
 * Accessibility Checker - Missing Form Label
 *
 * Purpose:
 * Detects <select> and <textarea> elements that are missing an accessible label
 * This includes the absence of:
 * - `aria-label` attribute
 * - `aria-labelledby` attribute
 * - `id` (so it can be referenced by a <label>)
 *
 * Detection strategy:
 * 1. Finds <select> or <textarea> elements
 * 2. Extracts full opening tag (handles multi-line and JSX braces)
 * 3. Checks for label attributes or an id
 * 4. If missing, adds a diagnostic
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
exports.checkMissingFormLabel = checkMissingFormLabel;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingFormLabel(lines, lineIndex, options) {
    const diagnostics = [];
    // Only process select or textarea elements
    if (!/<(select|textarea)\b/i.test(lines[lineIndex]))
        return diagnostics;
    const elementStartLine = lineIndex;
    const elementStartCol = lines[lineIndex].search(/<(select|textarea)\b/i);
    let fullText = "";
    let elementEndLine = lineIndex;
    let elementEndCol = 0;
    let depth = 0;
    let foundClosing = false;
    // Capture full tag content, handling multi-line and JSX expressions
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        for (let j = i === lineIndex ? elementStartCol : 0; j < line.length; j++) {
            const char = line[j];
            fullText += char;
            if (char === "{")
                depth++;
            if (char === "}")
                depth--;
            if (char === ">" && depth === 0) {
                elementEndLine = i;
                elementEndCol = j + 1;
                foundClosing = true;
                break;
            }
        }
        if (foundClosing)
            break;
        fullText += "\n";
    }
    if (!foundClosing)
        return diagnostics;
    const tagContent = fullText.trim();
    const hasAriaLabel = patterns_1.AriaPatterns.HAS_ARIA_LABEL.test(tagContent);
    const hasAriaLabelledBy = patterns_1.AriaPatterns.HAS_ARIA_LABELLEDBY.test(tagContent);
    const hasId = /id\s*=/i.test(tagContent);
    // If no accessible label attributes or id are found, report a diagnostic
    if (!hasAriaLabel && !hasAriaLabelledBy && !hasId) {
        const range = new vscode.Range(elementStartLine, elementStartCol, elementEndLine, elementEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingFormLabel"];
        const severity = options.severityOverrides?.["missingFormLabel"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingFormLabel"].severity);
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
