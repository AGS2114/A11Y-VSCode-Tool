"use strict";
/**
 * Accessibility Checker - Missing Page Title
 *
 * Purpose:
 * Detects whether a <title> element exists within the <head> of the HTML/JSX
 * and whether it contains meaningful content
 *
 * Detection strategy:
 * 1. Locate the <head> start and end lines
 * 2. Search within <head> for a <title> element
 * 3. If no <title> is found, flag the <head> section
 * 4. If a <title> exists but is empty or contains generic content (e.g., "Untitled"),
 *    flag the <title> itself.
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
exports.checkMissingPageTitle = checkMissingPageTitle;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingPageTitle(text, options) {
    const diagnostics = [];
    const lines = text.split("\n");
    let headStartLine = -1;
    let headEndLine = -1;
    // Locate <head> section
    for (let i = 0; i < lines.length; i++) {
        if (patterns_1.ElementPatterns.HEAD.test(lines[i])) {
            headStartLine = i;
        }
        if (patterns_1.ElementPatterns.HEAD_CLOSE.test(lines[i]) && headStartLine !== -1) {
            headEndLine = i;
            break;
        }
    }
    if (headStartLine === -1) {
        // No <head> tag found
        return diagnostics;
    }
    // Search for <title> within <head>
    let titleLineIndex = -1;
    let titleContent = "";
    for (let i = headStartLine; i <= (headEndLine === -1 ? lines.length - 1 : headEndLine); i++) {
        const strippedLine = lines[i]
            .replace(patterns_1.ContentPatterns.JSX_COMMENT, "")
            .replace(patterns_1.ContentPatterns.HTML_COMMENT, "");
        const titleMatch = strippedLine.match(/<title\b[^>]*>([^<]*)<\/title>/i);
        if (titleMatch) {
            titleLineIndex = i;
            titleContent = titleMatch[1].trim();
            break;
        }
    }
    // Case 1 - No <title> found - flag <head>
    if (titleLineIndex === -1) {
        const headLine = lines[headStartLine];
        const headMatch = headLine.match(patterns_1.ElementPatterns.HEAD);
        if (headMatch) {
            const startCol = headMatch.index || 0;
            const endLine = headEndLine !== -1 ? headEndLine : headStartLine;
            const endCol = headEndLine !== -1 ? lines[headEndLine].length : headLine.length;
            const item = diagnosticsMessages_1.diagnosticsMessages["missingPageTitle"];
            const severity = options.severityOverrides?.["missingPageTitle"] ??
                (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingPageTitle"].severity);
            const range = new vscode.Range(headStartLine, startCol, endLine, endCol);
            const diagnostic = new vscode.Diagnostic(range, item.message, severity);
            diagnostic.source = "A11y Assistant";
            diagnostic.code = item.criterion;
            diagnostics.push(diagnostic);
        }
    }
    // Case 2 - <title> exists but is empty or generic
    else if (!titleContent || patterns_1.ContentPatterns.GENERIC_TITLES.test(titleContent)) {
        const titleLine = lines[titleLineIndex];
        const titleMatch = titleLine.match(patterns_1.ElementPatterns.TITLE);
        if (titleMatch) {
            const startCol = titleMatch.index || 0;
            diagnostics.push((0, utils_1.createDiagnostic)("missingPageTitle", titleLineIndex, startCol, titleLine.length, options));
        }
    }
    return diagnostics;
}
