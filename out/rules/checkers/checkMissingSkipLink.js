"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkMissingSkipLink = checkMissingSkipLink;
function checkMissingSkipLink(text, options) {
    const diagnostics = [];
    const skipLinkRegex = /<a[^>]*href\s*=\s*["']#(main|content|skip)[^>]*>/i;
    if (!skipLinkRegex.test(text)) {
        const hasBody = /<body\b/i.test(text);
        if (hasBody) {
            const lines = text.split("\n");
            const bodyLineIndex = lines.findIndex((line) => /<body\b/i.test(line));
            if (bodyLineIndex !== -1) {
                diagnostics.push(createDiagnostic("missingSkipLink", bodyLineIndex, 0, lines[bodyLineIndex].length, options));
            }
        }
    }
    return diagnostics;
}
