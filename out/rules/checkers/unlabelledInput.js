"use strict";
/**
 * Accessibility Checker - Unlabelled Input
 *
 * Purpose:
 * Detects form input elements that lack accessible labels. Inputs without
 * labels are problematic for screen readers and keyboard navigation
 *
 * Detection strategy:
 * 1. Identify input elements using `ElementPatterns.FORM_INPUTS` regex
 * 2. Collect the full tag content, handling multiline and JSX expressions
 * 3. Check for accessible labeling:
 *    - aria-label attribute
 *    - aria-labelledby attribute
 *    - id attribute (assumes associated label exists)
 *    - type="hidden" inputs are ignored
 * 4. If no label-related attributes exist, create a diagnostic covering the
 *    full input element with default severity or overrides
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
exports.checkUnlabelledInput = checkUnlabelledInput;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkUnlabelledInput(lines, lineIndex, options) {
    const diagnostics = [];
    // Check if the current line contains an input element
    if (!patterns_1.ElementPatterns.FORM_INPUTS.test(lines[lineIndex]))
        return diagnostics;
    const inputStartCol = lines[lineIndex].search(patterns_1.ElementPatterns.FORM_INPUTS);
    let fullText = "";
    let depth = 0;
    let foundClosing = false;
    // Search forward for the end of the input tag, accounting for multiline and JSX
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        for (let j = i === lineIndex ? inputStartCol : 0; j < line.length; j++) {
            const char = line[j];
            fullText += char;
            if (char === "{")
                depth++;
            if (char === "}")
                depth--;
            if (char === ">" && depth === 0) {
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
    const hasId = /\bid\s*=/i.test(tagContent);
    const isHidden = /type\s*=\s*["']hidden["']/i.test(tagContent);
    // If no accessible label attributes are found and the input is not hidden, create a diagnostic
    if (!hasAriaLabel && !hasAriaLabelledBy && !hasId && !isHidden) {
        const tagNameMatch = tagContent.match(/^<([a-zA-Z][a-zA-Z0-9]*)/);
        const tagNameLength = tagNameMatch ? tagNameMatch[0].length : 1;
        const range = new vscode.Range(lineIndex, inputStartCol, lineIndex, inputStartCol + tagNameLength);
        const item = diagnosticsMessages_1.diagnosticsMessages["unlabelledInput"];
        const severity = options.severityOverrides?.["unlabelledInput"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["unlabelledInput"].severity);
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
