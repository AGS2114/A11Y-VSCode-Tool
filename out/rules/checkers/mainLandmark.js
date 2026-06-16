"use strict";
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
exports.checkMainLandmark = checkMainLandmark;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const utils_1 = require("../utils");
function checkMainLandmark(lines, lineIndex, options) {
    const diagnostics = [];
    // Only check on first line to avoid duplicate checks
    if (lineIndex !== 0)
        return diagnostics;
    // Handle empty files
    if (lines.length === 0)
        return diagnostics;
    const documentText = lines.join("\n");
    // Find all <main> tags - use a regex with 'g' flag for matchAll
    const mainTagRegex = /<main\b/gi;
    const mainTagMatches = Array.from(documentText.matchAll(mainTagRegex));
    // Find all role="main" attributes
    const roleMainRegex = /\brole\s*=\s*["']main["']/gi;
    const roleMainMatches = Array.from(documentText.matchAll(roleMainRegex));
    const totalMainLandmarks = mainTagMatches.length + roleMainMatches.length;
    // Case 1: No main landmark found
    if (totalMainLandmarks === 0) {
        // Find the first non-empty line for better diagnostic placement
        let targetLine = 0;
        let startCol = 0;
        let endCol = 1; // Minimum width of 1
        // Search for first meaningful content
        for (let i = 0; i < Math.min(lines.length, 10); i++) {
            const trimmed = lines[i].trim();
            if (trimmed.length > 0) {
                targetLine = i;
                startCol = lines[i].search(/\S/);
                if (startCol === -1)
                    startCol = 0;
                endCol = startCol + trimmed.length;
                break;
            }
        }
        // Fallback for files with only empty lines
        if (endCol === 1 && lines[targetLine]) {
            endCol = Math.max(1, lines[targetLine].length || 1);
        }
        const range = new vscode.Range(targetLine, startCol, targetLine, endCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingMainLandmark"];
        const severity = options.severityOverrides?.["missingMainLandmark"] ??
            vscode.DiagnosticSeverity.Warning;
        const diagnostic = new vscode.Diagnostic(range, item.message, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        diagnostics.push(diagnostic);
    }
    // Case 2: Multiple main landmarks found
    if (totalMainLandmarks > 1) {
        const allMatches = [
            ...mainTagMatches.map((match) => ({ match, isTag: true })),
            ...roleMainMatches.map((match) => ({ match, isTag: false })),
        ];
        // Skip the first one (it's allowed), flag all subsequent ones
        for (let i = 1; i < allMatches.length; i++) {
            const { match, isTag } = allMatches[i];
            const matchIndex = match.index;
            // Convert absolute character index to line/col
            const startPos = (0, utils_1.charIndexToLineCol)(lines, matchIndex);
            let endLine = startPos.line;
            let endCol = startPos.col + match[0].length;
            // For <main> tags, extend to the closing > bracket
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
            // Store metadata about the landmark
            diagnostic.landmarkType = isTag ? "tag" : "role";
            diagnostic.occurrenceNumber = i + 1;
            diagnostics.push(diagnostic);
        }
    }
    return diagnostics;
}
