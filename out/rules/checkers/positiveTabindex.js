"use strict";
/**
 * Accessibility Checker - Positive Tabindex
 *
 * Purpose:
 * Detects elements that use a positive `tabIndex` value (>0), which can
 * disrupt the natural keyboard navigation order and reduce accessibility
 *
 * Detection strategy:
 * 1. Searches each line for `tabIndex` attributes with positive numeric values
 * 2. Ignores matches that are inside comments
 * 3. Locates the full element containing the `tabIndex`:
 *    - Searches backward for the opening tag
 *    - Searches forward for the end of the opening tag and closing tag if needed
 * 4. Creates a diagnostic highlighting the entire element that has a positive tabindex
 * 5. Severity defaults to `Warning` but can be overridden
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
exports.checkPositiveTabindex = checkPositiveTabindex;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkPositiveTabindex(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    let match;
    while ((match = patterns_1.AttributePatterns.TABINDEX_POSITIVE.exec(line)) !== null) {
        const tabindexValue = match[1] || match[2];
        if (patterns_1.CommentChecker.isInsideComment(lines, lineIndex, match.index)) {
            continue;
        }
        if (tabindexValue && parseInt(tabindexValue) > 0) {
            const tabindexStartCol = match.index;
            let elementStartLine = lineIndex;
            let elementStartCol = -1;
            let tagName = "";
            let foundOpeningTag = false;
            // Locate the opening tag
            for (let searchLine = lineIndex; searchLine >= 0 && !foundOpeningTag; searchLine--) {
                const searchText = searchLine === lineIndex
                    ? lines[searchLine].substring(0, tabindexStartCol)
                    : lines[searchLine];
                const tagMatches = [...searchText.matchAll(/<(\w+)\b/g)];
                if (tagMatches.length > 0) {
                    const lastMatch = tagMatches[tagMatches.length - 1];
                    elementStartLine = searchLine;
                    elementStartCol = lastMatch.index;
                    tagName = lastMatch[1];
                    foundOpeningTag = true;
                    break;
                }
            }
            // If we found the opening tag, try to find the full element to create a more comprehensive diagnostic
            if (foundOpeningTag && elementStartCol !== -1) {
                // Locate the end of the element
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
                // If the opening tag is not self-closing, look for the closing tag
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
                // If we found the end of the element, create a diagnostic for the entire element
                if (foundEnd && elementEndCol !== -1) {
                    const item = diagnosticsMessages_1.diagnosticsMessages["positiveTabindex"];
                    const range = new vscode.Range(elementStartLine, elementStartCol, elementEndLine, elementEndCol);
                    const severity = options.severityOverrides?.["positiveTabindex"] ??
                        (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["positiveTabindex"].severity);
                    const diagnostic = new vscode.Diagnostic(range, item.message, severity);
                    diagnostic.source = "A11y Assistant";
                    diagnostic.code = item.criterion;
                    if (severity === vscode.DiagnosticSeverity.Error) {
                        diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
                    }
                    diagnostics.push(diagnostic);
                }
                else {
                    diagnostics.push((0, utils_1.createDiagnostic)("positiveTabindex", lineIndex, match.index, match.index + match[0].length, options));
                }
            }
            else {
                diagnostics.push((0, utils_1.createDiagnostic)("positiveTabindex", lineIndex, match.index, match.index + match[0].length, options));
            }
        }
    }
    return diagnostics;
}
