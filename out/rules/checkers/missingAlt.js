"use strict";
/**
 * Accessibility Checker - Missing alt attribute
 *
 * Purpose:
 * Detects <img> elements without meaningful alternative text (`alt`) for screen readers. Ensures
 * images either have a non-empty alt attribute, an aria-label, or are hidden via aria-hidden
 *
 * Detection strategy:
 * 1. Identifies <img> tags across one or multiple lines
 * 2. Collects the full tag text for analysis
 * 3. Checks for:
 *    - Non-empty alt attribute (both HTML-style alt="..." and JSX-style alt={...})
 *    - aria-label presence
 *    - aria-hidden="true"
 * 4. Flags any <img> missing all of the above as a diagnostic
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
exports.checkMissingAlt = checkMissingAlt;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingAlt(lines, lineIndex, options) {
    const diagnostics = [];
    // Only process lines with <img> tags
    if (!patterns_1.ElementPatterns.IMAGE.test(lines[lineIndex]))
        return diagnostics;
    const imgStartLine = lineIndex;
    let imgEndLine = lineIndex;
    let collectedTag = "";
    const imgStartCol = lines[lineIndex].search(patterns_1.ElementPatterns.IMAGE);
    // Collect the full <img ... /> tag, respecting JSX expression depth so that
    // a `>` character inside a JSX attribute (e.g. src={a > b ? x : y}) does
    // not terminate collection early.
    let depth = 0;
    let foundClose = false;
    for (let i = lineIndex; i < lines.length && !foundClose; i++) {
        const currentLine = lines[i];
        const startJ = i === lineIndex ? imgStartCol : 0;
        for (let j = startJ; j < currentLine.length; j++) {
            const ch = currentLine[j];
            if (ch === "{") {
                depth++;
                continue;
            }
            if (ch === "}") {
                depth--;
                continue;
            }
            if (ch === ">" && depth === 0) {
                // Include everything up to and including this `>`
                collectedTag += currentLine.slice(startJ, j + 1);
                imgEndLine = i;
                foundClose = true;
                break;
            }
        }
        if (!foundClose) {
            collectedTag += currentLine.slice(startJ) + "\n";
        }
    }
    if (!foundClose)
        return diagnostics;
    const tagContent = collectedTag.trim();
    // Check for accessibility attributes
    const hasAriaLabel = patterns_1.AriaPatterns.HAS_ARIA_LABEL.test(tagContent);
    const hasAriaHidden = /aria-hidden\s*=\s*["']true["']/i.test(tagContent);
    // Check for alt attribute (either HTML-style or JSX-style) and ensure it's not just whitespace
    const htmlAltMatch = tagContent.match(/\balt\s*=\s*["']([^"']*)["']/i);
    const jsxAltMatch = tagContent.match(/\balt\s*=\s*\{([^}]*)\}/i);
    const hasAltAttribute = htmlAltMatch !== null || jsxAltMatch !== null;
    let isWhitespaceOnly = false;
    if (htmlAltMatch) {
        // Only HTML-style alts can be trivially inspected for whitespace-only values
        const altValue = htmlAltMatch[1];
        isWhitespaceOnly = altValue.length > 0 && altValue.trim().length === 0;
    }
    const hasValidAlt = hasAltAttribute && !isWhitespaceOnly;
    // If the image lacks a valid alt attribute, an aria-label, and isn't hidden via aria-hidden, flag it as a diagnostic
    if (!hasValidAlt && !hasAriaLabel && !hasAriaHidden) {
        // Determine the exact range of the <img> tag for accurate diagnostics
        const lastLine = lines[imgEndLine];
        let imgEndCol = lastLine.length;
        // Scan backwards from the end of the collected tag to find the actual closing `>` character,
        // accounting for any JSX expressions that might contain `>` characters.
        let scanDepth = 0;
        const scanFrom = imgEndLine === imgStartLine ? imgStartCol : 0;
        for (let j = scanFrom; j < lastLine.length; j++) {
            const ch = lastLine[j];
            if (ch === "{") {
                scanDepth++;
                continue;
            }
            if (ch === "}") {
                scanDepth--;
                continue;
            }
            if (ch === ">" && scanDepth === 0) {
                imgEndCol = j + 1;
                break;
            }
        }
        // Construct the diagnostic range for the entire <img> tag, spanning multiple lines if necessary
        const range = new vscode.Range(imgStartLine, imgStartCol, imgEndLine, imgEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingAlt"];
        const severity = options.severityOverrides?.["missingAlt"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingAlt"].severity);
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
