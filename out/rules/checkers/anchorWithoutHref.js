"use strict";
/**
 * Accessibility Checker - Anchor element without href
 *
 * Purpose:
 * Detects <a> (anchor) elements that do not contain a valid href attribute
 * and are not explicitly repurposed with role="button"
 *
 * Detection strategy:
 * 1. Scans each line for opening <a> tags using regex
 * 2. Uses TagParser.extractOpeningTag to safely extract the full tag, including multi-line tags
 * 3. Extracts href using AttributeExtractor
 * 4. Determines invalid cases:
 *    - href attribute missing entirely
 *    - href attribute present but empty (href="")
 * 5. Excludes valid accessibility patterns where role="button" is explicitly defined
 * 6. Locates the closing </a> tag to highlight the full element range
 * 7. Creates and returns a VSCode Diagnostic representing the accessibility violation
 **/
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
const utils_1 = require("../utils");
const patterns_1 = require("../patterns");
function checkAnchorWithoutHref(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    // Iteratively searches the current line for all <a> opening tags
    // Uses RegExp.exec in a loop to support multiple anchors per line
    const anchorStartRegex = /<a\b/gi;
    let match;
    while ((match = anchorStartRegex.exec(line)) !== null) {
        const startIndex = match.index;
        const startLine = lineIndex;
        // Extracts the complete opening <a> tag, supporting multi-line attributes
        // Prevents false analysis on incomplete or partially parsed tags
        const { tag: fullTag, endLine: openingEndLine, endCol: openingEndIndex, found: tagComplete, } = patterns_1.TagParser.extractOpeningTag(lines, lineIndex, startIndex);
        if (tagComplete) {
            const href = patterns_1.AttributeExtractor.getHref(fullTag);
            const hrefAttributePresent = patterns_1.AttributePatterns.HREF_ATTRIBUTE.test(fullTag);
            const hasEmptyHref = hrefAttributePresent && href === "";
            const hasNoHref = !hrefAttributePresent;
            const hasRoleButton = patterns_1.AriaPatterns.HAS_ROLE_BUTTON.test(fullTag);
            if ((hasNoHref || hasEmptyHref) && !hasRoleButton) {
                // Searches forward to locate the corresponding closing </a> tag which allows the
                // diagnostic to cover the full element range instead of only the opening tag
                let closingLine = openingEndLine;
                let closingIndex = -1;
                let foundClosing = false;
                // Handles self-closing anchor tags (<a />), which do not have a separate closing tag
                const isSelfClosing = patterns_1.TagParser.isSelfClosing(fullTag);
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
                        (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["anchorWithoutHref"].severity);
                    const diagnostic = new vscode.Diagnostic(range, item.message, severity);
                    diagnostic.source = "A11y Assistant";
                    diagnostic.code = item.criterion;
                    if (severity === vscode.DiagnosticSeverity.Error) {
                        diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
                    }
                    diagnostics.push(diagnostic);
                }
                else {
                    diagnostics.push((0, utils_1.createDiagnostic)("anchorWithoutHref", startLine, startIndex, openingEndLine === startLine ? openingEndIndex : line.length, options));
                }
            }
        }
    }
    return diagnostics;
}
