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
exports.checkAnchorWithoutHref = checkAnchorWithoutHref;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkAnchorWithoutHref(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const anchorStartRegex = /<a\b/gi;
    let match;
    while ((match = anchorStartRegex.exec(line)) !== null) {
        const startIndex = match.index;
        const startLine = lineIndex;
        let fullTag = "";
        let currentLine = lineIndex;
        let tagComplete = false;
        let openingEndLine = lineIndex;
        let openingEndIndex = 0;
        while (currentLine < lines.length && !tagComplete) {
            const currentLineText = lines[currentLine];
            const searchStart = currentLine === lineIndex ? startIndex : 0;
            const portion = currentLineText.substring(searchStart);
            fullTag += portion;
            const closingBracket = portion.indexOf(">");
            if (closingBracket !== -1) {
                tagComplete = true;
                openingEndLine = currentLine;
                openingEndIndex = searchStart + closingBracket + 1;
                fullTag = fullTag.substring(0, fullTag.indexOf(">") + 1);
                break;
            }
            currentLine++;
        }
        if (tagComplete) {
            const hasHref = /href\s*=\s*["'][^"']*["']/i.test(fullTag);
            const hasEmptyHref = /href\s*=\s*["']["']/i.test(fullTag);
            if (!hasHref || hasEmptyHref) {
                let closingLine = openingEndLine;
                let closingIndex = -1;
                let foundClosing = false;
                const isSelfClosing = /\/>/.test(fullTag);
                if (isSelfClosing) {
                    closingLine = openingEndLine;
                    closingIndex = openingEndIndex;
                    foundClosing = true;
                }
                else {
                    while (closingLine < lines.length && !foundClosing) {
                        const closingLineText = lines[closingLine];
                        const searchFrom = closingLine === openingEndLine ? openingEndIndex : 0;
                        const closingMatch = closingLineText
                            .substring(searchFrom)
                            .match(/<\/a>/i);
                        if (closingMatch) {
                            closingIndex =
                                searchFrom + closingMatch.index + closingMatch[0].length;
                            foundClosing = true;
                            break;
                        }
                        closingLine++;
                    }
                }
                if (foundClosing) {
                    const item = diagnosticsMessages_1.diagnosticsMessages["anchorWithoutHref"];
                    const range = new vscode.Range(new vscode.Position(startLine, startIndex), new vscode.Position(closingLine, closingIndex));
                    const severity = options.severityOverrides?.["anchorWithoutHref"] ??
                        vscode.DiagnosticSeverity.Warning;
                    const diagnostic = new vscode.Diagnostic(range, item.message, severity);
                    diagnostic.source = "A11y Assistant";
                    diagnostic.code = item.criterion;
                    if (severity === vscode.DiagnosticSeverity.Error) {
                        diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
                    }
                    diagnostics.push(diagnostic);
                }
                else {
                    diagnostics.push(createDiagnostic("anchorWithoutHref", startLine, startIndex, openingEndLine === startLine ? openingEndIndex : line.length, options));
                }
            }
        }
    }
    return diagnostics;
}
