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
exports.checkEmptyButton = checkEmptyButton;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkEmptyButton(lines, lineIndex, options) {
    const diagnostics = [];
    if (!/<button\b/i.test(lines[lineIndex]))
        return diagnostics;
    let btnStartLine = lineIndex;
    let btnEndLine = lineIndex;
    let collectedText = "";
    let foundClosingTag = false;
    let btnStartCol = lines[lineIndex].search(/<button\b/i);
    for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
        const line = lines[i];
        collectedText += line + "\n";
        if (/<\/button>/i.test(line)) {
            btnEndLine = i;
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
    const openingTagStart = collectedText.search(/<button\b/i);
    if (openingTagStart === -1)
        return diagnostics;
    let depth = 0;
    let inString = false;
    let stringChar = "";
    let openingTagEnd = -1;
    for (let i = openingTagStart + 7; i < collectedText.length; i++) {
        const char = collectedText[i];
        if ((char === '"' || char === "'" || char === "`") &&
            collectedText[i - 1] !== "\\") {
            if (!inString) {
                inString = true;
                stringChar = char;
            }
            else if (char === stringChar) {
                inString = false;
            }
            continue;
        }
        if (inString)
            continue;
        if (char === "{") {
            depth++;
        }
        else if (char === "}") {
            depth--;
        }
        else if (char === ">" && depth === 0) {
            openingTagEnd = i;
            break;
        }
    }
    if (openingTagEnd === -1)
        return diagnostics;
    const closingTagStart = collectedText.toLowerCase().indexOf("</button>");
    if (closingTagStart === -1)
        return diagnostics;
    const innerContent = collectedText.slice(openingTagEnd + 1, closingTagStart);
    const visibleText = innerContent
        .replace(/<[^>]+>/g, "")
        .replace(/\{[^}]*\}/g, "")
        .replace(/[\r\n\t]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    if (visibleText.length === 0) {
        const lastLine = lines[btnEndLine];
        const closingTagIndex = lastLine.indexOf("</button>");
        const btnEndCol = closingTagIndex !== -1 ? closingTagIndex + 9 : lastLine.length;
        const range = new vscode.Range(btnStartLine, btnStartCol, btnEndLine, btnEndCol);
        const item = diagnosticsMessages_1.diagnosticsMessages["emptyButton"];
        const severity = options.severityOverrides?.["emptyButton"] ??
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
