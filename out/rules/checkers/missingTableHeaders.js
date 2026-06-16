"use strict";
/**
 * Accessibility Checker - Missing Table Headers
 *
 * Purpose:
 * Ensures that HTML tables include header cells (<th>) or
 * ARIA column headers for proper screen reader navigation
 *
 * Detection strategy:
 * 1. Only proceed if the current line contains a <table> element
 * 2. Scan up to the next 100 lines for:
 *    - <th> elements or role="columnheader"
 *    - </table> closing tag to determine table bounds
 * 3. If no headers are found, generate a diagnostic covering the entire table element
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
exports.checkMissingTableHeaders = checkMissingTableHeaders;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingTableHeaders(lines, lineIndex, options) {
    const diagnostics = [];
    if (!patterns_1.ElementPatterns.TABLE.test(lines[lineIndex]))
        return diagnostics;
    let hasHeader = false;
    let tableEndLine = lineIndex;
    let tableEndCol = lines[lineIndex].length;
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 100); i++) {
        const line = lines[i];
        // Detect <th> or role="columnheader"
        if (patterns_1.ElementPatterns.TABLE_HEADER.test(line) ||
            /role\s*=\s*["']columnheader["']/i.test(line)) {
            hasHeader = true;
            break;
        }
        // Detect closing </table> tag
        const closingMatch = line.match(/<\/table>/i);
        if (closingMatch) {
            tableEndLine = i;
            tableEndCol = closingMatch.index + closingMatch[0].length;
            break;
        }
    }
    if (!hasHeader) {
        const tableStartCol = lines[lineIndex].search(patterns_1.ElementPatterns.TABLE);
        const range = new vscode.Range(lineIndex, tableStartCol, tableEndLine, tableEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingTableHeaders"];
        const severity = options.severityOverrides?.["missingTableHeaders"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingTableHeaders"].severity);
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
