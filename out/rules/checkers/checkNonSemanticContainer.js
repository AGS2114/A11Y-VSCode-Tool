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
exports.checkNonSemanticContainer = checkNonSemanticContainer;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkNonSemanticContainer(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const elementMatch = line.match(/<(div|span)\b/i);
    if (!elementMatch)
        return diagnostics;
    const elementType = elementMatch[1].toLowerCase();
    const elementStartCol = elementMatch.index;
    let fullTag = "";
    let tagEndLine = lineIndex;
    let tagEndCol = 0;
    let foundClosing = false;
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 10); i++) {
        const currentLine = lines[i];
        const startPos = i === lineIndex ? elementStartCol : 0;
        const segment = currentLine.substring(startPos);
        fullTag += segment;
        const closeIndex = segment.indexOf(">");
        if (closeIndex !== -1) {
            tagEndLine = i;
            tagEndCol = startPos + closeIndex + 1;
            foundClosing = true;
            fullTag = fullTag.substring(0, fullTag.indexOf(">") + 1);
            break;
        }
        fullTag += "\n";
    }
    if (!foundClosing)
        return diagnostics;
    if (/\brole\s*=/.test(fullTag))
        return diagnostics;
    if (/\bon(Click|Change|Submit|KeyPress|KeyDown|KeyUp)\s*=/.test(fullTag)) {
        return diagnostics;
    }
    let contentLines = [];
    let closingTagLine = tagEndLine;
    let closingTagCol = 0;
    const openPattern = new RegExp(`<${elementType}\\b`, "gi");
    const closePattern = new RegExp(`</${elementType}>`, "gi");
    let nestDepth = 0;
    for (let i = tagEndLine; i < Math.min(lines.length, tagEndLine + 100); i++) {
        const startPos = i === tagEndLine ? tagEndCol : 0;
        const lineContent = lines[i].substring(startPos);
        const opens = lineContent.match(openPattern);
        const closes = lineContent.match(closePattern);
        nestDepth += opens ? opens.length : 0;
        nestDepth -= closes ? closes.length : 0;
        if (nestDepth < 0) {
            const closeIdx = lineContent.search(new RegExp(`</${elementType}>`, "i"));
            if (closeIdx >= 0) {
                contentLines.push(lineContent.substring(0, closeIdx));
                closingTagLine = i;
                closingTagCol = startPos + closeIdx + `</${elementType}>`.length;
            }
            break;
        }
        contentLines.push(lineContent);
    }
    const innerContent = contentLines.join("\n").trim();
    let suggestedElement = null;
    let reason = "";
    if (elementType === "div") {
        // Pattern 1 - Navigation links (3+ links or nav-related class)
        const linkMatches = innerContent.match(/<a\b[^>]*href/gi);
        const linkCount = linkMatches ? linkMatches.length : 0;
        const hasNavClass = /\b(?:className|class)\s*=\s*["'][^"']*\bnav\b/i.test(fullTag);
        if (linkCount >= 3 || (linkCount >= 1 && hasNavClass)) {
            suggestedElement = "nav";
            reason = "Contains navigation links";
        }
        // Pattern 2 - List wrapper
        if (!suggestedElement && /<ul\b|<ol\b/i.test(innerContent)) {
            suggestedElement = "nav";
            reason = "Contains a list (likely navigation)";
        }
        // Pattern 3 - Header/Footer/Aside by class name
        if (!suggestedElement) {
            const classMatch = fullTag.match(/\b(?:className|class)\s*=\s*["']([^"']*)["']/i);
            const className = classMatch ? classMatch[1].toLowerCase() : "";
            if (/\bheader\b/.test(className) || /\bsite-header\b/.test(className)) {
                suggestedElement = "header";
                reason = "Appears to be header content";
            }
            else if (/\bfooter\b/.test(className) ||
                /\bsite-footer\b/.test(className)) {
                suggestedElement = "footer";
                reason = "Appears to be footer content";
            }
            else if (/\bsidebar\b/.test(className) || /\baside\b/.test(className)) {
                suggestedElement = "aside";
                reason = "Appears to be sidebar/supplementary content";
            }
        }
        // Pattern 4 - Main content wrapper
        if (!suggestedElement) {
            const hasMainClass = /\b(?:className|class)\s*=\s*["'][^"']*\b(?:main|primary)(?:-content|-area)?\b/i.test(fullTag);
            const hasMainId = /\bid\s*=\s*["'](?:main|content|primary)["']/i.test(fullTag);
            if (hasMainClass || hasMainId) {
                suggestedElement = "main";
                reason = "Appears to be main content container";
            }
        }
        // Pattern 5 - Article or Section (heading + content)
        if (!suggestedElement) {
            const hasHeading = /<h[1-6]\b/i.test(innerContent);
            const hasParagraphs = /<p\b/i.test(innerContent);
            if (hasHeading && hasParagraphs) {
                const classMatch = fullTag.match(/\b(?:className|class)\s*=\s*["']([^"']*)["']/i);
                const className = classMatch ? classMatch[1].toLowerCase() : "";
                const hasTime = /<time\b/i.test(innerContent);
                if (/\b(?:article|post|blog|story)\b/.test(className) || hasTime) {
                    suggestedElement = "article";
                    reason =
                        "Contains heading and content (appears to be standalone article)";
                }
                else {
                    suggestedElement = "section";
                    reason = "Contains heading and content (thematic grouping)";
                }
            }
        }
    }
    // Pattern 6 - Span for clickable text
    if (elementType === "span" && !suggestedElement) {
        const hasCursorPointer = /\bcursor\s*:\s*["']?pointer["']?/.test(fullTag) ||
            /\bstyle\s*=\s*[{"'][^}"']*cursor\s*:\s*["']?pointer/i.test(fullTag);
        const classMatch = fullTag.match(/\b(?:className|class)\s*=\s*["']([^"']*)["']/i);
        const className = classMatch ? classMatch[1].toLowerCase() : "";
        const hasClickableClass = /\b(?:link|clickable|button)\b/.test(className);
        if (hasCursorPointer || hasClickableClass) {
            const hasHrefChild = /<a\b[^>]*href/i.test(innerContent);
            suggestedElement = hasHrefChild ? "a" : "button";
            reason = hasHrefChild
                ? "Clickable text with navigation"
                : "Clickable text (interactive control)";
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
