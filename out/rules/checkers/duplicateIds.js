"use strict";
/**
 * Accessibility Checker - Duplicate id attributes
 *
 * Purpose:
 * Detects duplicate id attribute values within a document. The id attribute must be
 * unique across the entire DOM. Duplicate ids break document structure integrity,
 * causing incorrect element targeting for assistive technologies, labels, scripts,
 * and fragment navigation
 *
 * Detection strategy:
 * 1. Scans each line for id attributes using AttributePatterns.ID_ATTRIBUTE
 * 2. Records every discovered id value and its corresponding line locations
 * 3. Identifies ids that appear more than once in the document
 * 4. Locates the exact id attribute position on each duplicate line
 * 5. Creates and returns VSCode Diagnostics for each duplicate occurrence
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkDuplicateIds = checkDuplicateIds;
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkDuplicateIds(text, options) {
    const diagnostics = [];
    // Map of id value → list of line indices where it appears
    const ids = new Map();
    const lines = text.split("\n");
    // First pass - collect all id occurrences
    lines.forEach((line, lineIndex) => {
        let match;
        const idPattern = new RegExp(patterns_1.AttributePatterns.ID_ATTRIBUTE.source, "gi");
        while ((match = idPattern.exec(line))) {
            const id = match[1];
            if (!ids.has(id)) {
                ids.set(id, []);
            }
            ids.get(id).push(lineIndex);
        }
    });
    // Second pass - report diagnostics for ids that appear more than once
    ids.forEach((lineIndices, id) => {
        if (lineIndices.length > 1) {
            lineIndices.forEach((lineIndex) => {
                const line = lines[lineIndex];
                // Escape regex special characters in id to safely locate exact attribute
                const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                const match = line.match(new RegExp(`id\\s*=\\s*["']${escapedId}["']`, "i"));
                if (match) {
                    const start = line.indexOf(match[0]);
                    const end = start + match[0].length;
                    diagnostics.push((0, utils_1.createDiagnostic)("duplicateId", lineIndex, start, end, options));
                }
            });
        }
    });
    return diagnostics;
}
