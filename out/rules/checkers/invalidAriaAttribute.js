"use strict";
/**
 * Accessibility Checker - Invalid ARIA attributes and values
 *
 * Purpose:
 * Detects invalid or misused ARIA attributes in JSX/HTML lines.
 * Ensures both attribute names and their assigned values conform
 * to the ARIA specification to maintain accessibility for assistive
 * technologies
 *
 * Detection strategy:
 * 1. Scans a single line for ARIA attributes using regex
 * 2. Flags attributes not recognised as valid ARIA attributes
 * 3. Checks attribute values, including standard string values and
 *    JSX-bound values, against the set of valid values
 * 4. Reports diagnostics highlighting the offending attribute or value,
 *    with suggestions for valid values where available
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
exports.checkInvalidAriaAttribute = checkInvalidAriaAttribute;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const utils_1 = require("../utils");
function checkInvalidAriaAttribute(line, lineIndex, options) {
    const diagnostics = [];
    // Check for invalid ARIA attribute names
    const ariaAttrRegex = /aria-([a-z]+)/gi;
    let match;
    while ((match = ariaAttrRegex.exec(line))) {
        const fullAttr = match[0].toLowerCase();
        if (!(0, utils_1.isValidAriaAttribute)(fullAttr)) {
            const start = match.index;
            const end = match.index + match[0].length;
            diagnostics.push((0, utils_1.createDiagnostic)("invalidAriaAttribute", lineIndex, start, end, options));
        }
    }
    // Check standard attribute values
    const ariaValueRegex = /(aria-[a-z]+)\s*=\s*["']([^"']+)["']/gi;
    let valueMatch;
    while ((valueMatch = ariaValueRegex.exec(line))) {
        const attrName = valueMatch[1].toLowerCase();
        const attrValue = valueMatch[2].toLowerCase();
        if (!(0, utils_1.isValidAriaValue)(attrName, attrValue)) {
            const start = valueMatch.index;
            const end = valueMatch.index + valueMatch[0].length;
            const item = diagnosticsMessages_1.diagnosticsMessages["invalidAriaAttribute"];
            const severity = options.severityOverrides?.["invalidAriaAttribute"] ??
                (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["invalidAriaAttribute"].severity);
            const validValues = (0, utils_1.getValidAriaValues)(attrName);
            const message = validValues
                ? `${item.message}: '${attrName}' has invalid value '${attrValue}' (valid: ${validValues.join(", ")})`
                : item.message;
            diagnostics.push(Object.assign(new vscode.Diagnostic(new vscode.Range(lineIndex, start, lineIndex, end), message, severity), {
                source: "A11y Assistant",
                code: item.criterion,
                tags: severity === vscode.DiagnosticSeverity.Error
                    ? [vscode.DiagnosticTag.Unnecessary]
                    : undefined,
            }));
        }
    }
    // Check JSX-bound attribute values like aria-label={"value"}
    const ariaJsxValueRegex = /(aria-[a-z]+)\s*=\s*\{["']([^"']+)["'][^}]*\}/gi;
    let jsxValueMatch;
    while ((jsxValueMatch = ariaJsxValueRegex.exec(line))) {
        const attrName = jsxValueMatch[1].toLowerCase();
        const attrValue = jsxValueMatch[2].toLowerCase();
        if (!(0, utils_1.isValidAriaValue)(attrName, attrValue)) {
            const start = jsxValueMatch.index;
            const end = jsxValueMatch.index + jsxValueMatch[0].length;
            const item = diagnosticsMessages_1.diagnosticsMessages["invalidAriaAttribute"];
            const severity = options.severityOverrides?.["invalidAriaAttribute"] ??
                (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["invalidAriaAttribute"].severity);
            const validValues = (0, utils_1.getValidAriaValues)(attrName);
            const message = validValues
                ? `${item.message}: '${attrName}' has invalid value '${attrValue}' (valid: ${validValues.join(", ")})`
                : item.message;
            diagnostics.push(Object.assign(new vscode.Diagnostic(new vscode.Range(lineIndex, start, lineIndex, end), message, severity), {
                source: "A11y Assistant",
                code: item.criterion,
                tags: severity === vscode.DiagnosticSeverity.Error
                    ? [vscode.DiagnosticTag.Unnecessary]
                    : undefined,
            }));
        }
    }
    return diagnostics;
}
