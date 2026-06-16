"use strict";
/**
 * Accessibility Checker - Non-Semantic Containers
 *
 * Purpose:
 * Detects <div> and <span> elements used as interactive or meaningful
 * containers without semantic HTML roles, and suggests more appropriate
 * semantic alternatives based on their content and attributes
 *
 * Detection strategy:
 * 1. Only checks lines containing <div> or <span>
 * 2. Skips elements with an explicit ARIA role
 * 3. Collects the inner content of the element to analyze its purpose:
 *    - Clickable spans/divs → suggest <button> or <a>
 *    - Divs containing multiple links → suggest <nav>
 *    - Header, footer, sidebar, main content → suggest <header>, <footer>, <aside>, <main>
 *    - Article or section content → suggest <article> or <section>
 * 4. Uses class names, click handlers, inline styles, and inner content
 *    to infer semantic meaning
 * 5. Generates a diagnostic with a suggested semantic element and rationale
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
exports.checkNonSemanticContainer = checkNonSemanticContainer;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
function checkNonSemanticContainer(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const elementMatch = line.match(/<(div|span)\b/i);
    if (!elementMatch)
        return diagnostics;
    const elementType = elementMatch[1].toLowerCase();
    const elementStartCol = elementMatch.index;
    // Collect the full opening tag, accounting for JSX expressions that may contain `>` characters
    let fullTag = "";
    let tagEndLine = lineIndex;
    let tagEndCol = 0;
    let foundOpeningEnd = false;
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 10); i++) {
        const currentLine = lines[i];
        const startPos = i === lineIndex ? elementStartCol : 0;
        const segment = currentLine.substring(startPos);
        fullTag += i === lineIndex ? segment : "\n" + segment;
        const closeIndex = segment.indexOf(">");
        if (closeIndex !== -1) {
            tagEndLine = i;
            tagEndCol = startPos + closeIndex + 1;
            foundOpeningEnd = true;
            // Trim fullTag to just the opening tag text
            const absoluteClose = fullTag.indexOf(">");
            fullTag = fullTag.substring(0, absoluteClose + 1);
            break;
        }
    }
    if (!foundOpeningEnd)
        return diagnostics;
    // Skip elements that already have an ARIA role - they are semantically labelled.
    if (patterns_1.AriaPatterns.HAS_ROLE.test(fullTag))
        return diagnostics;
    // Self-closing elements have no content to analyse.
    if (/\/>$/.test(fullTag.trim()))
        return diagnostics;
    // Collect the inner content of this element, accounting for nested elements of the same type and
    // multiline content, until we find the matching closing tag.
    let contentLines = [];
    let closingTagLine = tagEndLine;
    let closingTagCol = tagEndCol;
    let nestDepth = 0;
    let foundClosingTag = false;
    const openPattern = new RegExp(`<${elementType}\\b`, "gi");
    const closePattern = new RegExp(`</${elementType}>`, "gi");
    const closeTagStr = `</${elementType}>`;
    for (let i = tagEndLine; i < Math.min(lines.length, tagEndLine + 100); i++) {
        const startPos = i === tagEndLine ? tagEndCol : 0;
        const lineSlice = lines[i].substring(startPos);
        // Scan the line character by character to find matching close tag at depth 0
        let pos = 0;
        while (pos < lineSlice.length) {
            const openMatch = new RegExp(`<${elementType}\\b`, "i").exec(lineSlice.substring(pos));
            const closeMatch = new RegExp(`</${elementType}>`, "i").exec(lineSlice.substring(pos));
            const openPos = openMatch ? pos + openMatch.index : Infinity;
            const closePos = closeMatch ? pos + closeMatch.index : Infinity;
            if (openPos === Infinity && closePos === Infinity) {
                contentLines.push(lineSlice.substring(pos));
                pos = lineSlice.length;
            }
            else if (openPos < closePos) {
                nestDepth++;
                pos = openPos + openMatch[0].length;
                contentLines.push(lineSlice.substring(0, openPos));
                contentLines.push(openMatch[0]);
            }
            else {
                if (nestDepth === 0) {
                    contentLines.push(lineSlice.substring(0, closePos));
                    closingTagLine = i;
                    closingTagCol = startPos + closePos + closeTagStr.length;
                    foundClosingTag = true;
                    break;
                }
                else {
                    nestDepth--;
                    contentLines.push(lineSlice.substring(0, closePos + closeTagStr.length));
                    pos = closePos + closeTagStr.length;
                }
            }
        }
        if (foundClosingTag)
            break;
        if (i !== tagEndLine)
            contentLines.push("\n");
    }
    if (!foundClosingTag)
        return diagnostics;
    // Analyse content and attributes to determine the best semantic element
    const innerContent = contentLines.join("").trim();
    const className = patterns_1.AttributeExtractor.getClassName(fullTag);
    let suggestedElement = null;
    let reason = "";
    if (elementType === "span") {
        const hasButtonClass = patterns_1.ClassNameMatcher.isButton(className);
        const hasClickableClass = patterns_1.ClassNameMatcher.isClickable(className);
        const hasCursorPointer = /\bcursor\s*:\s*["']?pointer["']?/.test(fullTag) ||
            /\bstyle\s*=\s*[{"'][^}"']*cursor\s*:\s*["']?pointer/i.test(fullTag);
        const hasClickHandler = patterns_1.EventHandlerPatterns.ON_CLICK.test(fullTag);
        if (hasButtonClass ||
            (hasClickHandler && (hasCursorPointer || hasClickableClass))) {
            suggestedElement = "button";
            reason = "Clickable text with button-like styling or behaviour";
        }
        if (!suggestedElement) {
            const hasLinkClass = patterns_1.ClassNameMatcher.isLink(className);
            const hasHrefChild = /<a\b[^>]*href/i.test(innerContent);
            if (hasLinkClass || hasHrefChild) {
                suggestedElement = "a";
                reason = "Link-like text or contains navigation element";
            }
        }
        if (!suggestedElement && (hasCursorPointer || hasClickHandler)) {
            suggestedElement = "button";
            reason = "Interactive element without semantic meaning";
        }
    }
    if (elementType === "div") {
        const linkMatches = innerContent.match(/<a\b[^>]*href/gi);
        const linkCount = linkMatches ? linkMatches.length : 0;
        const hasNavClass = patterns_1.ClassNameMatcher.isNavigation(className);
        if (linkCount >= 3 || (linkCount >= 1 && hasNavClass)) {
            suggestedElement = "nav";
            reason = "Contains navigation links";
        }
        if (!suggestedElement && /<ul\b|<ol\b/i.test(innerContent)) {
            suggestedElement = "nav";
            reason = "Contains a list (likely navigation)";
        }
        if (!suggestedElement) {
            if (patterns_1.ClassNameMatcher.isHeader(className)) {
                suggestedElement = "header";
                reason = "Appears to be header content";
            }
            else if (patterns_1.ClassNameMatcher.isFooter(className)) {
                suggestedElement = "footer";
                reason = "Appears to be footer content";
            }
            else if (patterns_1.ClassNameMatcher.isSidebar(className)) {
                suggestedElement = "aside";
                reason = "Appears to be sidebar/supplementary content";
            }
        }
        if (!suggestedElement && patterns_1.ClassNameMatcher.isMainContent(className)) {
            suggestedElement = "main";
            reason = "Appears to be main content container";
        }
        if (!suggestedElement) {
            const hasHeading = /<h[1-6]\b/i.test(innerContent);
            const hasParagraphs = /<p\b/i.test(innerContent);
            if (hasHeading && hasParagraphs) {
                const hasTime = /<time\b/i.test(innerContent);
                if (patterns_1.ClassNameMatcher.isArticle(className) || hasTime) {
                    suggestedElement = "article";
                    reason =
                        "Contains heading and content (appears to be standalone article)";
                }
                else if (patterns_1.ClassNameMatcher.isSection(className)) {
                    suggestedElement = "section";
                    reason = "Contains heading and content (thematic grouping)";
                }
            }
        }
        if (!suggestedElement && patterns_1.EventHandlerPatterns.ON_CLICK.test(fullTag)) {
            const hasCursorPointer = /\bcursor\s*:\s*["']?pointer["']?/.test(fullTag) ||
                /\bstyle\s*=\s*[{"'][^}"']*cursor\s*:\s*["']?pointer/i.test(fullTag);
            if (hasCursorPointer || patterns_1.ClassNameMatcher.isButton(className)) {
                suggestedElement = "button";
                reason = "Interactive div with click handler";
            }
        }
    }
    if (suggestedElement) {
        const range = new vscode.Range(lineIndex, elementStartCol, closingTagLine, closingTagCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["nonSemanticContainer"];
        const severity = options.severityOverrides?.["nonSemanticContainer"] ??
            vscode.DiagnosticSeverity.Information;
        const diagnostic = new vscode.Diagnostic(range, `${item.message} (Suggested: <${suggestedElement}> - ${reason})`, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        diagnostic.suggestedElement = suggestedElement;
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
