"use strict";
/**
 * Accessibility Checker - Missing main landmark
 *
 * Purpose:
 * Detects documents that do not contain a primary main landmark, either as a semantic
 * <main> element or an element with role="main". The main landmark identifies the primary
 * content region of the page and enables assistive technology users to quickly navigate
 * to the core content
 *
 * Detection strategy:
 * 1. Executes only once per document (lineIndex === 0) to avoid duplicate diagnostics
 * 2. Joins all lines into a single document string for full-document pattern matching
 * 3. Skips detection for client components ("use client") where the main landmark may
 *    be defined at a higher layout level
 * 4. Searches for semantic <main> elements using ElementPatterns.MAIN_LANDMARK
 * 5. Searches for elements with role="main" using LandmarkPatterns.ROLE_MAIN_IN_TAG
 * 6. Counts the total number of detected main landmarks from both semantic and ARIA sources
 * 7. If no main landmark exists, identifies the first meaningful line in the document
 * 8. Creates and returns a VSCode Diagnostic highlighting the document start region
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
exports.checkMissingMainLandmark = checkMissingMainLandmark;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingMainLandmark(lines, lineIndex, options) {
    const diagnostics = [];
    if (lineIndex !== 0)
        return diagnostics;
    if (lines.length === 0)
        return diagnostics;
    // Joins all lines into a single string for full-document regex analysis
    const documentText = lines.join("\n");
    const isClientComponent = /^\s*["']use client["']/m.test(documentText);
    if (isClientComponent)
        return diagnostics;
    // Searches for both semantic <main> and ARIA role="main" landmarks, as either one satisfies accessibility requirements
    const mainTagMatches = Array.from(documentText.matchAll(patterns_1.ElementPatterns.MAIN_LANDMARK));
    // Matches for both semantic <main> and ARIA role="main" landmarks are counted, as either one satisfies accessibility requirements
    const roleMainMatches = Array.from(documentText.matchAll(patterns_1.LandmarkPatterns.ROLE_MAIN_IN_TAG));
    // The total count of main landmarks is the sum of both semantic and ARIA matches, as either one satisfies accessibility requirements
    const totalMainLandmarks = mainTagMatches.length + roleMainMatches.length;
    // If no main landmarks are found, creates a diagnostic at the first meaningful line of the document
    if (totalMainLandmarks === 0) {
        let targetLine = 0;
        let startCol = 0;
        let endCol = 1;
        for (let i = 0; i < Math.min(lines.length, 10); i++) {
            const trimmed = lines[i].trim();
            if (trimmed.length > 0) {
                targetLine = i;
                startCol = lines[i].search(/\S/);
                if (startCol === -1)
                    startCol = 0;
                endCol = startCol + trimmed.length;
                break;
            }
        }
        if (endCol === 1 && lines[targetLine]) {
            endCol = Math.max(1, lines[targetLine].length || 1);
        }
        // Creates a diagnostic covering the first meaningful line, which is likely where the main landmark should be defined
        const range = new vscode.Range(targetLine, startCol, targetLine, endCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingMainLandmark"];
        const severity = options.severityOverrides?.["missingMainLandmark"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["missingMainLandmark"].severity);
        const diagnostic = new vscode.Diagnostic(range, item.message, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
