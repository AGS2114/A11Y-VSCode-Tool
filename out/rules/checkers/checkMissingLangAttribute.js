"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkMissingLangAttribute = checkMissingLangAttribute;
function checkMissingLangAttribute(text, options) {
    const diagnostics = [];
    const htmlRegex = /<html\b([^>]*)>/i;
    const match = htmlRegex.exec(text);
    if (match) {
        const attrs = match[1];
        const hasLang = /lang\s*=/i.test(attrs);
        if (!hasLang) {
            const lines = text.split("\n");
            const lineIndex = lines.findIndex((line) => htmlRegex.test(line));
            if (lineIndex !== -1) {
                const line = lines[lineIndex];
                const tagMatch = line.match(htmlRegex);
                if (tagMatch) {
                    const start = line.indexOf(tagMatch[0]);
                    const end = start + tagMatch[0].length;
                    diagnostics.push(createDiagnostic("missingLangAttribute", lineIndex, start, end, options));
                }
            }
        }
    }
    return diagnostics;
}
