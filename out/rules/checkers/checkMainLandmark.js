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
function checkMainLandmark(lines, lineIndex, options) {
    const diagnostics = [];
    if (lineIndex !== 0)
        return diagnostics;
    const documentText = lines.join("\n");
    const mainTagMatches = Array.from(documentText.matchAll(/<main\b[^>]*>/gi));
    const roleMainMatches = Array.from(documentText.matchAll(/\brole\s*=\s*["']main["']/gi));
    const totalMainLandmarks = mainTagMatches.length + roleMainMatches.length;
    // Case 1 - No main landmark found
    if (totalMainLandmarks === 0) {
        const range = new vscode.Range(0, 0, 0, lines[0].length);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingMainLandmark"];
        const severity = options.severityOverrides?.["missingMainLandmark"] ??
            vscode.DiagnosticSeverity.Warning;
        const diagnostic = new vscode.Diagnostic(range, item.message, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        diagnostics.push(diagnostic);
    }
    // Case 2 - Multiple main landmarks found
    if (totalMainLandmarks > 1) {
        const allMatches = [
            ...mainTagMatches.map((match) => ({ match, isTag: true })),
            ...roleMainMatches.map((match) => ({ match, isTag: false })),
        ];
        for (let i = 1; i < allMatches.length; i++) {
            const { match, isTag } = allMatches[i];
            const matchIndex = match.index;
            let currentLine = 0;
            let charCount = 0;
            for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
                const lineLength = lines[lineIdx].length + 1;
                if (charCount + lineLength > matchIndex) {
                    currentLine = lineIdx;
                    break;
                }
                charCount += lineLength;
            }
            const charInLine = matchIndex - charCount;
            const matchLength = match[0].length;
            let endChar = charInLine + matchLength;
            let endLine = currentLine;
            if (isTag) {
                const remainingText = documentText.substring(matchIndex);
                const closingBracket = remainingText.indexOf(">");
                if (closingBracket !== -1) {
                    const endIndex = matchIndex + closingBracket + 1;
                    charCount = 0;
                    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
                        const lineLength = lines[lineIdx].length + 1;
                        if (charCount + lineLength > endIndex) {
                            endLine = lineIdx;
                            endChar = endIndex - charCount;
                            break;
                        }
                        charCount += lineLength;
                    }
                }
            }
            const range = new vscode.Range(currentLine, charInLine, endLine, endChar);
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
