"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRedundantAriaRole = checkRedundantAriaRole;
function checkRedundantAriaRole(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const implicitRoles = {
        button: "button",
        nav: "navigation",
        main: "main",
        aside: "complementary",
        article: "article",
        section: "region",
        form: "form",
        header: "banner",
        footer: "contentinfo",
        a: "link",
    };
    for (const [element, role] of Object.entries(implicitRoles)) {
        const regex = new RegExp(`<${element}\\b[^>]*role\\s*=\\s*["']${role}["']`, "gi");
        let match;
        while ((match = regex.exec(line)) !== null) {
            diagnostics.push(createDiagnostic("redundantAriaRole", lineIndex, match.index, match.index + match[0].length, options));
        }
    }
    return diagnostics;
}
