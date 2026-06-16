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
exports.checkEmptyHeading = checkEmptyHeading;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkEmptyHeading(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const headingRegex = /<(h[1-6])\b/gi;
    let match;
    while ((match = headingRegex.exec(line)) !== null) {
        const headingLevel = match[1].toLowerCase();
        const headingStartLine = lineIndex;
        const headingStartCol = match.index;
        let openingTagEndLine = lineIndex;
        let openingTagEndCol = -1;
        let attributes = "";
        let foundOpeningEnd = false;
        let depth = 0;
        let inString = false;
        let stringChar = "";
        for (let i = lineIndex; i < lines.length && !foundOpeningEnd; i++) {
            const currentLine = lines[i];
            const searchStart = i === lineIndex ? headingStartCol : 0;
            const searchText = currentLine.substring(searchStart);
            for (let j = 0; j < searchText.length; j++) {
                const char = searchText[j];
                const prevChar = j > 0 ? searchText[j - 1] : "";
                if ((char === '"' || char === "'" || char === "`") &&
                    prevChar !== "\\") {
                    if (inString && char === stringChar) {
                        inString = false;
                        stringChar = "";
                    }
                    else if (!inString) {
                        inString = true;
                        stringChar = char;
                    }
                }
                if (!inString) {
                    if (char === "{") {
                        depth++;
                    }
                    else if (char === "}") {
                        depth--;
                    }
                    else if (char === ">" && depth === 0) {
                        openingTagEndLine = i;
                        openingTagEndCol = searchStart + j + 1;
                        foundOpeningEnd = true;
                        for (let k = lineIndex; k <= i; k++) {
                            const start = k === lineIndex ? headingStartCol : 0;
                            const end = k === i ? searchStart + j : lines[k].length;
                            attributes += lines[k].substring(start, end);
                        }
                        break;
                    }
                }
            }
            if (foundOpeningEnd)
                break;
            if (i - lineIndex > 20)
                break;
        }
        if (!foundOpeningEnd)
            continue;
        const isSelfClosing = /\/>$/.test(attributes.trim());
        if (isSelfClosing) {
            const item = diagnosticsMessages_1.diagnosticsMessages["emptyHeading"];
            const range = new vscode.Range(new vscode.Position(headingStartLine, headingStartCol), new vscode.Position(openingTagEndLine, openingTagEndCol));
            const severity = options.severityOverrides?.["emptyHeading"] ??
                vscode.DiagnosticSeverity.Warning;
            const diagnostic = new vscode.Diagnostic(range, item.message, severity);
            diagnostic.source = "A11y Assistant";
            diagnostic.code = item.criterion;
            if (severity === vscode.DiagnosticSeverity.Error) {
                diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
            }
            diagnostics.push(diagnostic);
            continue;
        }
        let closingTagLine = openingTagEndLine;
        let closingTagCol = -1;
        let content = "";
        let foundClosing = false;
        const closingTagRegex = new RegExp(`</${headingLevel}>`, "i");
        for (let i = openingTagEndLine; i < lines.length && !foundClosing; i++) {
            const currentLine = lines[i];
            const searchStart = i === openingTagEndLine ? openingTagEndCol : 0;
            const searchText = currentLine.substring(searchStart);
            const closingMatch = searchText.match(closingTagRegex);
            if (closingMatch) {
                content += searchText.substring(0, closingMatch.index);
                closingTagLine = i;
                closingTagCol =
                    searchStart + closingMatch.index + closingMatch[0].length;
                foundClosing = true;
                break;
            }
            else {
                content += searchText;
            }
            if (i - openingTagEndLine > 20)
                break;
        }
        if (!foundClosing)
            continue;
        const hasAriaLabel = /aria-label\s*=\s*["'][^"']+["']/i.test(attributes);
        const hasAriaLabelledBy = /aria-labelledby\s*=\s*["'][^"']+["']/i.test(attributes);
        const textContent = content
            .replace(/<[^>]*>/g, "")
            .replace(/\{[^}]*\}/g, "")
            .trim();
        const hasTextContent = textContent.length > 0;
        if (!hasTextContent && !hasAriaLabel && !hasAriaLabelledBy) {
            const item = diagnosticsMessages_1.diagnosticsMessages["emptyHeading"];
            const range = new vscode.Range(new vscode.Position(headingStartLine, headingStartCol), new vscode.Position(closingTagLine, closingTagCol));
            const severity = options.severityOverrides?.["emptyHeading"] ??
                vscode.DiagnosticSeverity.Warning;
            const diagnostic = new vscode.Diagnostic(range, item.message, severity);
            diagnostic.source = "A11y Assistant";
            diagnostic.code = item.criterion;
            if (severity === vscode.DiagnosticSeverity.Error) {
                diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
            }
            diagnostics.push(diagnostic);
        }
    }
    return diagnostics;
}
