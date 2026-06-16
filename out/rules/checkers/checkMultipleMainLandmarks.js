"use strict";
/**
 * Accessibility Checker - Multiple main landmarks
 *
 * Purpose:
 * Detects documents that contain more than one main landmark. A valid accessible document
 * must contain exactly one primary main landmark, defined either as a semantic <main> element
 * or an element with role="main". Multiple main landmarks create ambiguity for assistive
 * technologies, preventing users from reliably identifying the primary content region
 *
 * Detection strategy:
 * 1. Executes only once per document (lineIndex === 0) to avoid duplicate reporting
 * 2. Joins all document lines into a single string to allow full-document pattern scanning
 * 3. Strips JSX and HTML comments while preserving character positions to maintain accurate indexing
 * 4. Detects semantic <main> elements using regex pattern matching
 * 5. Detects role="main" ARIA landmarks using regex pattern matching
 * 6. Combines all detected main landmark occurrences
 * 7. If more than one main landmark exists, reports diagnostics for every occurrence after the first
 *    The first landmark is assumed to be valid; all subsequent ones are violations
 * 8. Converts character indices into precise line and column positions
 * 9. Creates and returns VSCode Diagnostics identifying each duplicate landmark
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
exports.checkMultipleMainLandmarks = checkMultipleMainLandmarks;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const utils_1 = require("../utils");
function checkMultipleMainLandmarks(lines, lineIndex, options) {
    const diagnostics = [];
    // Run only once per document to prevent duplicate diagnostics
    if (lineIndex !== 0)
        return diagnostics;
    if (lines.length === 0)
        return diagnostics;
    const documentText = lines.join("\n");
    // Remove JSX and HTML comments while preserving string length
    // This prevents false positives from commented-out landmarks while keeping indices aligned with original document positions
    const strippedText = documentText
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, (m) => " ".repeat(m.length))
        .replace(/<!--[\s\S]*?-->/g, (m) => " ".repeat(m.length));
    // Detects semantic <main> landmarks using regex
    const mainTagRegex = /<main\b/gi;
    const mainTagMatches = Array.from(strippedText.matchAll(mainTagRegex));
    // Detects ARIA landmarks with role="main" using regex
    const roleMainRegex = /\brole\s*=\s*["']main["']/gi;
    const roleMainMatches = Array.from(strippedText.matchAll(roleMainRegex));
    // The total count of main landmarks is the sum of both semantic and ARIA matches, as either one satisfies accessibility requirements
    const totalMainLandmarks = mainTagMatches.length + roleMainMatches.length;
    // If more than one main landmark is found, creates diagnostics for every occurrence after the first
    // The first occurrence is assumed to be valid - all landmakrs agfter the fact are violations that create ambiguity for assistive technologies
    if (totalMainLandmarks > 1) {
        const allMatches = [
            ...mainTagMatches.map((match) => ({ match, isTag: true })),
            ...roleMainMatches.map((match) => ({ match, isTag: false })),
        ];
        for (let i = 1; i < allMatches.length; i++) {
            const { match, isTag } = allMatches[i];
            const matchIndex = match.index;
            const startPos = (0, utils_1.charIndexToLineCol)(lines, matchIndex);
            let endLine = startPos.line;
            let endCol = startPos.col + match[0].length;
            if (isTag) {
                const remainingText = documentText.substring(matchIndex);
                const closingBracket = remainingText.indexOf(">");
                if (closingBracket !== -1) {
                    const endIndex = matchIndex + closingBracket + 1;
                    const endPos = (0, utils_1.charIndexToLineCol)(lines, endIndex);
                    endLine = endPos.line;
                    endCol = endPos.col;
                }
            }
            const range = new vscode.Range(startPos.line, startPos.col, endLine, endCol);
            const item = diagnosticsMessages_1.diagnosticsMessages["multipleMainLandmarks"];
            const severity = options.severityOverrides?.["multipleMainLandmarks"] ??
                vscode.DiagnosticSeverity.Error;
            const diagnostic = new vscode.Diagnostic(range, `${item.message} (${totalMainLandmarks} found)`, severity);
            diagnostic.source = "A11y Assistant";
            diagnostic.code = item.criterion;
            diagnostic.landmarkType = isTag ? "tag" : "role";
            diagnostic.occurrenceNumber = i + 1;
            diagnostics.push(diagnostic);
        }
    }
    return diagnostics;
}
