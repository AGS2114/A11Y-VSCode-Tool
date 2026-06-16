"use strict";
/**
 * Accessibility Checker - Missing Skip Link
 *
 * Purpose:
 * Ensures that pages include a "skip to main content" link for
 * keyboard users and screen reader users
 *
 * Detection strategy:
 * 1. Look for a skip link pattern in the text
 * 2. If not found, locate the <body> tag and mark that line
 * 3. Create a diagnostic pointing to the <body> line as the location
 *    where a skip link should be added
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkMissingSkipLink = checkMissingSkipLink;
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingSkipLink(text, options) {
    const diagnostics = [];
    // If no skip link exists
    if (!patterns_1.ContentPatterns.SKIP_LINK.test(text)) {
        // Find the <body> tag as a reference point
        if (patterns_1.ElementPatterns.BODY.test(text)) {
            const lines = text.split("\n");
            const bodyLineIndex = lines.findIndex((line) => patterns_1.ElementPatterns.BODY.test(line));
            if (bodyLineIndex !== -1) {
                diagnostics.push((0, utils_1.createDiagnostic)("missingSkipLink", bodyLineIndex, 0, lines[bodyLineIndex].length, options));
            }
        }
    }
    return diagnostics;
}
