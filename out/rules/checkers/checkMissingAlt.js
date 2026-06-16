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
exports.checkMissingAlt = checkMissingAlt;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkMissingAlt(lines, lineIndex, options) {
    const diagnostics = [];
    if (!/<img\b/i.test(lines[lineIndex]))
        return diagnostics;
    let imgStartLine = lineIndex;
    let imgEndLine = lineIndex;
    let collectedTag = "";
    let imgStartCol = lines[lineIndex].search(/<img\b/i);
    for (let i = lineIndex; i < lines.length; i++) {
        const currentLine = lines[i];
        collectedTag += currentLine + "\n";
        if (/>/i.test(currentLine)) {
            imgEndLine = i;
            break;
        }
    }
    const tagContent = collectedTag.trim();
    const hasAriaLabel = /aria-label\s*=/i.test(tagContent);
    const altMatch = tagContent.match(/alt\s*=\s*["']([^"']*)["']/i);
    const hasValidAlt = altMatch && altMatch[1].trim().length > 0;
    if (!hasValidAlt && !hasAriaLabel) {
        const lastLine = lines[imgEndLine];
        const closingBracketIndex = lastLine.indexOf(">");
        const imgEndCol = closingBracketIndex !== -1 ? closingBracketIndex + 1 : lastLine.length;
        const range = new vscode.Range(imgStartLine, imgStartCol, imgEndLine, imgEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingAlt"];
        const severity = options.severityOverrides?.["missingAlt"] ??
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
