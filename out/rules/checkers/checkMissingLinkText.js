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
exports.checkMissingLinkText = checkMissingLinkText;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkMissingLinkText(lines, lineIndex, options) {
    const diagnostics = [];
    if (!/<a\b/i.test(lines[lineIndex]))
        return diagnostics;
    let linkStartLine = lineIndex;
    let linkStartCol = lines[lineIndex].search(/<a\b/i);
    let linkEndLine = lineIndex;
    let collectedText = "";
    let foundClosingTag = false;
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        collectedText += line + "\n";
        if (/<\/a>/i.test(line)) {
            linkEndLine = i;
            foundClosingTag = true;
            break;
        }
    }
    if (!foundClosingTag)
        return diagnostics;
    const hasAriaLabel = /aria-label\s*=/i.test(collectedText);
    const hasAriaLabelledBy = /aria-labelledby\s*=/i.test(collectedText);
    const hasTitle = /title\s*=/i.test(collectedText);
    if (hasAriaLabel || hasAriaLabelledBy || hasTitle) {
        return diagnostics;
    }
    const contentMatch = collectedText.match(/<a\b[^>]*>([\s\S]*?)<\/a>/i);
    if (!contentMatch)
        return diagnostics;
    const innerContent = contentMatch[1];
    const strippedContent = innerContent
        .replace(/<[^>]+>/g, "")
        .replace(/\{[^}]+\}/g, "")
        .replace(/[\r\n\t]/g, "")
        .trim();
    if (strippedContent.length === 0) {
        const lastLine = lines[linkEndLine];
        const closingTagIndex = lastLine.indexOf("</a>");
        const linkEndCol = closingTagIndex !== -1 ? closingTagIndex + 4 : lastLine.length;
        const range = new vscode.Range(linkStartLine, linkStartCol, linkEndLine, linkEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["missingLinkText"];
        const severity = options.severityOverrides?.["missingLinkText"] ??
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
