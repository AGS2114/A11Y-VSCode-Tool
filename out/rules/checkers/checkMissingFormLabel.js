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
exports.checkMissingFormLabel = checkMissingFormLabel;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkMissingFormLabel(lines, lineIndex, options) {
    const diagnostics = [];
    if (!/<(select|textarea)\b/i.test(lines[lineIndex]))
        return diagnostics;
    let elementStartLine = lineIndex;
    let elementStartCol = lines[lineIndex].search(/<(select|textarea)\b/i);
    let fullText = "";
    let elementEndLine = lineIndex;
    let elementEndCol = 0;
    let depth = 0;
    let foundClosing = false;
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        for (let j = i === lineIndex ? elementStartCol : 0; j < line.length; j++) {
            const char = line[j];
            fullText += char;
            if (char === "{")
                depth++;
            if (char === "}")
                depth--;
            if (char === ">" && depth === 0) {
                elementEndLine = i;
                elementEndCol = j + 1;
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
    const hasAriaLabel = /aria-label\s*=/i.test(tagContent);
    const hasAriaLabelledBy = /aria-labelledby\s*=/i.test(tagContent);
    const hasId = /id\s*=/i.test(tagContent);
    if (!hasAriaLabel && !hasAriaLabelledBy && !hasId) {
        const range = new vscode.Range(elementStartLine, elementStartCol, elementEndLine, elementEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingFormLabel"];
        const severity = options.severityOverrides?.["missingFormLabel"] ??
            vscode.DiagnosticSeverity.Warning;
        const diagnostic = new vscode.Diagnostic(range, item.message, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        if (severity === vscode.DiagnosticSeverity.Error) {
            diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
        }
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
