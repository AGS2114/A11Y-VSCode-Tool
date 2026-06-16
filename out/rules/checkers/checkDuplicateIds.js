"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkDuplicateIds = checkDuplicateIds;
function checkDuplicateIds(text, options) {
    const diagnostics = [];
    const ids = new Map();
    const lines = text.split("\n");
    lines.forEach((line, lineIndex) => {
        const lineRegex = /id\s*=\s*["']([^"']+)["']/gi;
        let match;
        while ((match = lineRegex.exec(line))) {
            const id = match[1];
            if (!ids.has(id)) {
                ids.set(id, []);
            }
            ids.get(id).push(lineIndex);
        }
    });
    ids.forEach((lineIndices, id) => {
        if (lineIndices.length > 1) {
            lineIndices.forEach((lineIndex) => {
                const line = lines[lineIndex];
                const match = line.match(new RegExp(`id\\s*=\\s*["']${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`, "i"));
                if (match) {
                    const start = line.indexOf(match[0]);
                    const end = start + match[0].length;
                    diagnostics.push(createDiagnostic("duplicateId", lineIndex, start, end, options));
                }
            });
        }
    });
    return diagnostics;
}
