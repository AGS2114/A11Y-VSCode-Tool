"use strict";
/**
 * Accessibility Checker - Missing Navigation Landmark
 *
 * Purpose:
 * Detects container elements (<header>, <footer>, <aside>, <div>, etc.)
 * that function as navigation areas but are missing proper ARIA roles
 * or semantic landmarks (role="navigation")
 *
 * Detection strategy:
 * 1. Identify container elements on the current line
 * 2. Skip elements that already have role="navigation" or are inside a <nav>
 * 3. Count links within the element to infer navigational purpose
 * 4. Optionally use class names (e.g., "nav") as a heuristic
 * 5. Flag the element if it appears to serve as navigation without a landmark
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
exports.checkMissingNavLandmark = checkMissingNavLandmark;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingNavLandmark(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    let match;
    while ((match = patterns_1.ElementPatterns.CONTAINER_ELEMENTS.exec(line)) !== null) {
        const elementType = match[1].toLowerCase();
        const elementStartLine = lineIndex;
        const elementStartCol = match.index;
        const elementLine = line.substring(elementStartCol);
        const elementOpenTagEnd = elementLine.indexOf(">");
        // Skip if the element already has role="navigation"
        if (elementOpenTagEnd !== -1) {
            const elementOpenTag = elementLine.substring(0, elementOpenTagEnd + 1);
            if (patterns_1.LandmarkPatterns.ROLE_NAVIGATION_IN_TAG.test(elementOpenTag)) {
                continue;
            }
        }
        // Skip if inside a <nav> landmark
        let insideNav = false;
        for (let i = Math.max(0, lineIndex - 10); i < lineIndex; i++) {
            if (patterns_1.ElementPatterns.NAVIGATION.test(lines[i])) {
                insideNav = true;
                break;
            }
        }
        if (insideNav)
            continue;
        // Find closing tag and gather info about links
        const closingTagPattern = new RegExp(`</${elementType}>`, "i");
        let elementEndLine = lineIndex;
        let elementEndCol = line.length;
        let linkCount = 0;
        let hasNavClass = false;
        const className = patterns_1.AttributeExtractor.getClassName(line);
        if (className && patterns_1.ClassNameMatcher.isNavigation(className)) {
            hasNavClass = true;
        }
        for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
            const currentLine = lines[i];
            if (patterns_1.ElementPatterns.ANCHOR_WITH_HREF.test(currentLine)) {
                linkCount++;
            }
            const closingMatch = currentLine.match(closingTagPattern);
            if (closingMatch && i > lineIndex) {
                elementEndLine = i;
                elementEndCol = closingMatch.index + closingMatch[0].length;
                break;
            }
        }
        // Determine if element is likely navigation
        const isNavigation = linkCount >= 3 ||
            (linkCount >= 2 && hasNavClass) ||
            (linkCount >= 2 &&
                (elementType === "header" ||
                    elementType === "footer" ||
                    elementType === "aside"));
        if (isNavigation) {
            const range = new vscode.Range(elementStartLine, elementStartCol, elementEndLine, elementEndCol);
            const item = diagnosticsMessages_1.diagnosticsMessages["missingNavLandmark"];
            const severity = options.severityOverrides?.["missingNavLandmark"] ??
                (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingNavLandmark"].severity);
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
