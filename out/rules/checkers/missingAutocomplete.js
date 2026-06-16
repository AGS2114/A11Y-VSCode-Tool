"use strict";
/**
 * Accessibility Checker - Missing Autocomplete
 *
 * Purpose:
 * Detects <input> and <textarea> fields that likely collect personal data
 * but are missing the `autocomplete` attribute, which helps assistive technologies
 * and browser autofill
 *
 * Detection strategy:
 * 1. Finds input or textarea elements
 * 2. Extracts full opening tag
 * 3. Determines type, name, and id of field
 * 4. Checks if autocomplete attribute is missing
 * 5. Flags fields that collect personal data or match known textarea patterns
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
exports.checkMissingAutocomplete = checkMissingAutocomplete;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
// Matches start of input or textarea elements
const FIELD_TAG_START = /<(input|textarea)\b/i;
// Common textarea fields that likely contain personal data
const TEXTAREA_PERSONAL_DATA_PATTERNS = [
    /bio|about/i,
    /description/i,
    /summary/i,
    /notes?/i,
    /message/i,
    /comment/i,
    /feedback/i,
];
function checkMissingAutocomplete(lines, lineIndex, options) {
    const diagnostics = [];
    const currentLine = lines[lineIndex];
    if (!FIELD_TAG_START.test(currentLine))
        return diagnostics;
    const inputStartLine = lineIndex;
    const inputStartCol = currentLine.search(FIELD_TAG_START);
    const isTextarea = /<textarea\b/i.test(currentLine.substring(inputStartCol));
    // Extract full opening tag (handles multi-line tags)
    const openingTag = patterns_1.TagParser.extractOpeningTag(lines, inputStartLine, inputStartCol);
    if (!openingTag.found)
        return diagnostics;
    const tagContent = openingTag.tag;
    // Get field attributes
    const inputType = patterns_1.AttributeExtractor.getType(tagContent) || "text";
    const inputName = patterns_1.AttributeExtractor.getName(tagContent);
    const inputId = patterns_1.AttributeExtractor.getId(tagContent);
    const hasAutocomplete = patterns_1.AttributePatterns.AUTOCOMPLETE.test(tagContent);
    if (hasAutocomplete)
        return diagnostics;
    const nameId = (inputName + " " + inputId).toLowerCase();
    const matchesTextareaPattern = isTextarea && TEXTAREA_PERSONAL_DATA_PATTERNS.some((p) => p.test(nameId));
    // Only flag if field collects personal data or matches known textarea patterns
    if (patterns_1.InputValidator.collectsPersonalData(inputType, inputName, inputId) ||
        matchesTextareaPattern) {
        const range = new vscode.Range(inputStartLine, inputStartCol, openingTag.endLine, openingTag.endCol);
        const severity = options.severityOverrides?.["missingAutocomplete"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingAutocomplete"].severity);
        const diagnostic = new vscode.Diagnostic(range, diagnosticsMessages_1.diagnosticsMessages.missingAutocomplete.message, severity);
        diagnostic.code = "missingAutocomplete";
        diagnostic.source = "A11y Assistant";
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
