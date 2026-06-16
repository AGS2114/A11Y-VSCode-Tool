"use strict";
/**
 * Accessibility Checker - Redundant ARIA Role
 *
 * Purpose:
 * Identifies elements that explicitly specify a `role` attribute which is
 * already implied by the element type (implicit ARIA role). Redundant roles
 * add unnecessary verbosity and may confuse assistive technologies
 *
 * Detection strategy:
 * 1. Iterates through known implicit roles for HTML elements
 * 2. Searches each line for elements matching those types
 * 3. Extracts the opening tag of the element
 * 4. Checks if the tag contains a `role` attribute equal to its implicit role
 * 5. If found, creates a diagnostic highlighting the redundant `role` usage
 * 6. Uses default severity, with optional overrides
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRedundantAriaRole = checkRedundantAriaRole;
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkRedundantAriaRole(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    // Iterate through known implicit roles and check for redundant role attributes
    for (const [element, role] of Object.entries(patterns_1.ImplicitRoleHelper.IMPLICIT_ROLES)) {
        const openTagPattern = new RegExp(`<${element}\\b`, "gi");
        let tagStartMatch;
        while ((tagStartMatch = openTagPattern.exec(line)) !== null) {
            const tagStartCol = tagStartMatch.index;
            const { tag, endLine, endCol, found } = patterns_1.TagParser.extractOpeningTag(lines, lineIndex, tagStartCol);
            if (!found)
                continue;
            const redundantRoleRegex = new RegExp(`role\\s*=\\s*["']${role}["']`, "i");
            if (redundantRoleRegex.test(tag)) {
                diagnostics.push((0, utils_1.createDiagnostic)("redundantAriaRole", lineIndex, tagStartCol, endLine === lineIndex ? endCol : line.length, options));
            }
        }
    }
    return diagnostics;
}
