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
exports.checkHeadingHierarchy = checkHeadingHierarchy;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkHeadingHierarchy(text, options) {
    const diagnostics = [];
    const headings = [];
    const lines = text.split("\n");
    lines.forEach((line, lineIndex) => {
        const lineRegex = /<h([1-6])\b/gi;
        let match;
        while ((match = lineRegex.exec(line))) {
            headings.push({ level: parseInt(match[1]), lineIndex, match });
        }
    });
    for (let i = 1; i < headings.length; i++) {
        const current = headings[i];
        const previous = headings[i - 1];
        if (current.level - previous.level > 1) {
            const startLine = current.lineIndex;
            const startCol = current.match.index ?? 0;
            let endLine = startLine;
            let endCol = lines[startLine].length;
            const closingTag = `</h${current.level}>`;
            let found = false;
            for (let j = startLine; j < lines.length; j++) {
                const closingIndex = lines[j].indexOf(closingTag);
                if (closingIndex !== -1) {
                    endLine = j;
                    endCol = closingIndex + closingTag.length;
                    found = true;
                    break;
                }
            }
            if (!found) {
                endLine = startLine;
                const openingTagEnd = lines[startLine].indexOf(">", startCol);
                endCol =
                    openingTagEnd !== -1 ? openingTagEnd + 1 : lines[startLine].length;
            }
            const range = new vscode.Range(startLine, startCol, endLine, endCol);
            const item = diagnosticsMessages_1.diagnosticsMessages["poorHeadingHierarchy"];
            const severity = options.severityOverrides?.["poorHeadingHierarchy"] ??
                vscode.DiagnosticSeverity.Warning;
            const diagnostic = new vscode.Diagnostic(range, item.message, severity);
            diagnostic.source = "A11y Assistant";
            diagnostic.code = item.criterion;
            if (severity === vscode.DiagnosticSeverity.Error) {
                diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
            }
            diagnostics.push(diagnostic);
        }
    }
    return diagnostics;
}
