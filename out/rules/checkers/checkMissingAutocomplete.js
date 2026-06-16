"use strict";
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
exports.getA11yStatistics = getA11yStatistics;
exports.checkMissingAutocomplete = checkMissingAutocomplete;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkMissingAutocomplete(lines, lineIndex, options) {
    const diagnostics = [];
    if (!/<input\b/i.test(lines[lineIndex]))
        return diagnostics;
    let inputStartLine = lineIndex;
    let inputStartCol = lines[lineIndex].search(/<input\b/i);
    let fullText = "";
    let inputEndLine = lineIndex;
    let inputEndCol = 0;
    let depth = 0;
    let foundClosing = false;
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        for (let j = i === lineIndex ? inputStartCol : 0; j < line.length; j++) {
            const char = line[j];
            fullText += char;
            if (char === "{")
                depth++;
            if (char === "}")
                depth--;
            if (char === ">" && depth === 0) {
                inputEndLine = i;
                inputEndCol = j + 1;
                foundClosing = true;
                break;
            }
        }
        if (foundClosing)
            break;
        fullText += "\n";
    }
    if (!foundClosing)
        return diagnostics;
    const tagContent = fullText.trim();
    const typeMatch = tagContent.match(/type\s*=\s*["']([^"']+)["']/i);
    const nameMatch = tagContent.match(/name\s*=\s*["']([^"']+)["']/i);
    const idMatch = tagContent.match(/id\s*=\s*["']([^"']+)["']/i);
    const autocompleteMatch = tagContent.match(/auto[Cc]omplete\s*=/);
    const inputType = typeMatch?.[1]?.toLowerCase() || "text";
    const inputName = nameMatch?.[1]?.toLowerCase() || "";
    const inputId = idMatch?.[1]?.toLowerCase() || "";
    const hasAutocomplete = !!autocompleteMatch;
    if (hasAutocomplete)
        return diagnostics;
    const personalDataTypes = [
        "email",
        "tel",
        "url",
        "text",
        "search",
        "password",
    ];
    const personalDataPatterns = [
        /email/i,
        /phone|tel|mobile|fax/i,
        /address|street|city|country|postal|zip/i,
        /name|fname|lname|firstname|lastname|fullname/i,
        /username|user/i,
        /organization|company/i,
        /birthday|bday|birthdate/i,
        /cc|card|credit/i,
    ];
    const isPersonalDataType = personalDataTypes.includes(inputType);
    const nameMatchesPattern = personalDataPatterns.some((pattern) => pattern.test(inputName) || pattern.test(inputId));
    if (isPersonalDataType &&
        (nameMatchesPattern || inputType === "email" || inputType === "tel")) {
        const range = new vscode.Range(inputStartLine, inputStartCol, inputEndLine, inputEndCol);
        const severity = options.severityOverrides?.["missingAutocomplete"] ??
            vscode.DiagnosticSeverity.Warning;
        const diagnostic = new vscode.Diagnostic(range, diagnosticsMessages_1.diagnosticsMessages.missingAutocomplete.message, severity);
        diagnostic.code = "missingAutocomplete";
        diagnostic.source = "a11y";
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
// --- Helper Function --- //
function getA11yStatistics(diagnostics) {
    const stats = {
        total: diagnostics.length,
        byType: {},
        bySeverity: {},
    };
    diagnostics.forEach((diag) => {
        const type = diag.code?.toString() || "unknown";
        const severity = vscode.DiagnosticSeverity[diag.severity];
        stats.byType[type] = (stats.byType[type] || 0) + 1;
        stats.bySeverity[severity] = (stats.bySeverity[severity] || 0) + 1;
    });
    return stats;
}
