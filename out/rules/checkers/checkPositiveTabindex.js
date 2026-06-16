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
exports.checkPositiveTabindex = checkPositiveTabindex;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkPositiveTabindex(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const tabindexRegex = /tabIndex?\s*=\s*(?:\{([1-9]\d*)\}|["']([1-9]\d*)["'])/gi;
    let match;
    while ((match = tabindexRegex.exec(line)) !== null) {
        const tabindexValue = match[1] || match[2];
        if (tabindexValue && parseInt(tabindexValue) > 0) {
            const tabindexStartCol = match.index;
            let elementStartLine = lineIndex;
            let elementStartCol = -1;
            let tagName = "";
            let foundOpeningTag = false;
            for (let searchLine = lineIndex; searchLine >= 0 && !foundOpeningTag; searchLine--) {
                const searchText = searchLine === lineIndex
                    ? lines[searchLine].substring(0, tabindexStartCol)
                    : lines[searchLine];
                const tagMatches = [...searchText.matchAll(/<(\w+)\b/g)];
                if (tagMatches.length > 0) {
                    const lastMatch = tagMatches[tagMatches.length - 1];
                    const afterTag = searchLine === lineIndex
                        ? searchText.substring(lastMatch.index + lastMatch[0].length)
                        : searchText.substring(lastMatch.index + lastMatch[0].length) +
                            lines.slice(searchLine + 1, lineIndex + 1).join("\n");
                    const hasClosingBracket = searchLine === lineIndex
                        ? false
                        : afterTag
                            .substring(0, afterTag.indexOf("tabIndex"))
                            .includes(">");
                    if (!hasClosingBracket || searchLine === lineIndex) {
                        elementStartLine = searchLine;
                        elementStartCol = lastMatch.index;
                        tagName = lastMatch[1];
                        foundOpeningTag = true;
                        break;
                    }
                }
            }
            if (foundOpeningTag && elementStartCol !== -1) {
                let elementEndLine = lineIndex;
                let elementEndCol = -1;
                let foundEnd = false;
                let openingTagCloseLine = lineIndex;
                let openingTagCloseCol = -1;
                for (let searchLine = lineIndex; searchLine < lines.length && !foundEnd; searchLine++) {
                    const searchStart = searchLine === lineIndex ? tabindexStartCol : 0;
                    const searchText = lines[searchLine].substring(searchStart);
                    const closeMatch = searchText.match(/>/);
                    if (closeMatch) {
                        openingTagCloseLine = searchLine;
                        openingTagCloseCol = searchStart + closeMatch.index + 1;
                        const beforeClose = searchText.substring(0, closeMatch.index);
                        if (/\/$/.test(beforeClose.trim())) {
                            elementEndLine = openingTagCloseLine;
                            elementEndCol = openingTagCloseCol;
                            foundEnd = true;
                        }
                        break;
                    }
                }
                if (!foundEnd && openingTagCloseCol !== -1) {
                    const closingTagRegex = new RegExp(`</${tagName}>`, "i");
                    for (let searchLine = openingTagCloseLine; searchLine < lines.length; searchLine++) {
                        const searchStart = searchLine === openingTagCloseLine ? openingTagCloseCol : 0;
                        const searchText = lines[searchLine].substring(searchStart);
                        const closingMatch = searchText.match(closingTagRegex);
                        if (closingMatch) {
                            elementEndLine = searchLine;
                            elementEndCol =
                                searchStart + closingMatch.index + closingMatch[0].length;
                            foundEnd = true;
                            break;
                        }
                    }
                }
                if (foundEnd && elementEndCol !== -1) {
                    const item = diagnosticsMessages_1.diagnosticsMessages["positiveTabindex"];
                    const range = new vscode.Range(new vscode.Position(elementStartLine, elementStartCol), new vscode.Position(elementEndLine, elementEndCol));
                    const severity = options.severityOverrides?.["positiveTabindex"] ??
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
                    diagnostics.push(createDiagnostic("positiveTabindex", lineIndex, match.index, match.index + match[0].length, options));
                }
            }
            else {
                diagnostics.push(createDiagnostic("positiveTabindex", lineIndex, match.index, match.index + match[0].length, options));
            }
        }
    }
    return diagnostics;
}
