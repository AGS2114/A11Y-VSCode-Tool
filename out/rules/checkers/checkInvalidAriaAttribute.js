"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkInvalidAriaAttribute = checkInvalidAriaAttribute;
function checkInvalidAriaAttribute(line, lineIndex, options) {
    const diagnostics = [];
    const validAriaAttributes = [
        "aria-label",
        "aria-labelledby",
        "aria-describedby",
        "aria-hidden",
        "aria-live",
        "aria-atomic",
        "aria-relevant",
        "aria-busy",
        "aria-controls",
        "aria-current",
        "aria-details",
        "aria-disabled",
        "aria-dropeffect",
        "aria-errormessage",
        "aria-expanded",
        "aria-flowto",
        "aria-grabbed",
        "aria-haspopup",
        "aria-invalid",
        "aria-keyshortcuts",
        "aria-level",
        "aria-modal",
        "aria-multiline",
        "aria-multiselectable",
        "aria-orientation",
        "aria-owns",
        "aria-placeholder",
        "aria-posinset",
        "aria-pressed",
        "aria-readonly",
        "aria-required",
        "aria-roledescription",
        "aria-selected",
        "aria-setsize",
        "aria-sort",
        "aria-valuemax",
        "aria-valuemin",
        "aria-valuenow",
        "aria-valuetext",
    ];
    const ariaRegex = /aria-([a-z]+)/gi;
    let match;
    while ((match = ariaRegex.exec(line))) {
        const fullAttr = match[0];
        if (!validAriaAttributes.includes(fullAttr.toLowerCase())) {
            const start = 0;
            const end = line.length;
            diagnostics.push(createDiagnostic("invalidAriaAttribute", lineIndex, start, end, options));
        }
    }
    return diagnostics;
}
