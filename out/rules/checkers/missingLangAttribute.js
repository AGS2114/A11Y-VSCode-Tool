"use strict";
/**
 * Accessibility Checker - Missing HTML lang Attribute
 *
 * Purpose:
 * Ensures the <html> element includes a `lang` attribute, which is critical for
 * screen readers and assistive technologies to identify the page language
 *
 * Detection strategy:
 * 1. Find the <html> tag in the text
 * 2. Check its attributes for `lang`
 * 3. If missing, create a diagnostic highlighting the <html> tag
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkMissingLangAttribute = checkMissingLangAttribute;
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkMissingLangAttribute(text, options) {
    const diagnostics = [];
    // Match the opening <html> tag
    const htmlRegex = /<html\b([^>]*)>/i;
    const match = htmlRegex.exec(text);
    if (match) {
        const attrs = match[1];
        const hasLang = patterns_1.AttributePatterns.LANG_ATTRIBUTE.test(attrs);
        if (!hasLang) {
            const lines = text.split("\n");
            const lineIndex = lines.findIndex((line) => patterns_1.ElementPatterns.HTML.test(line));
            if (lineIndex !== -1) {
                const line = lines[lineIndex];
                const tagMatch = line.match(htmlRegex);
                if (tagMatch) {
                    const start = line.indexOf(tagMatch[0]);
                    const end = start + tagMatch[0].length;
                    diagnostics.push((0, utils_1.createDiagnostic)("missingLangAttribute", lineIndex, start, end, options));
                }
            }
        }
    }
    return diagnostics;
}
