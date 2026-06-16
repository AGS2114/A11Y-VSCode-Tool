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
exports.checkSubmitButtonOutsideForm = checkSubmitButtonOutsideForm;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkSubmitButtonOutsideForm(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const elementMatch = line.match(/<(button|input)\b/i);
    if (!elementMatch) {
        return diagnostics;
    }
    const elementType = elementMatch[1].toLowerCase();
    let openingTag = line;
    let openingEndLine = lineIndex;
    if (!/>/.test(line)) {
        for (let i = lineIndex + 1; i < lines.length; i++) {
            openingTag += "\n" + lines[i];
            openingEndLine = i;
            if (/>/.test(lines[i]))
                break;
        }
    }
    if (!/type\s*=\s*["']submit["']/i.test(openingTag)) {
        return diagnostics;
    }
    let insideForm = false;
    for (let i = lineIndex - 1; i >= 0; i--) {
        const currentLine = lines[i];
        if (/<\/form>/i.test(currentLine)) {
            break;
        }
        if (/<form\b/i.test(currentLine)) {
            insideForm = true;
            break;
        }
    }
    if (insideForm) {
        return diagnostics;
    }
    let endLine = openingEndLine;
    const isSelfClosing = /\/>\s*$/.test(openingTag) || elementType === "input";
    if (!isSelfClosing && elementType === "button") {
        let depth = 0;
        for (let i = lineIndex; i < lines.length; i++) {
            const currentLine = lines[i];
            if (/<button\b/i.test(currentLine)) {
                depth++;
            }
            if (/<\/button>/i.test(currentLine)) {
                depth--;
                if (depth === 0) {
                    endLine = i;
                    break;
                }
            }
        }
    }
    // --- Create diagnostic covering full element ---
    const message = diagnosticsMessages_1.diagnosticsMessages.submitButtonOutsideForm.message;
    const severity = options.severityOverrides?.submitButtonOutsideForm ??
        vscode.DiagnosticSeverity.Warning;
    const range = new vscode.Range(lineIndex, 0, endLine, lines[endLine].length);
    const diagnostic = new vscode.Diagnostic(range, message, severity);
    diagnostic.source = "A11y Assistant";
    diagnostic.code = diagnosticsMessages_1.diagnosticsMessages.submitButtonOutsideForm.criterion;
    diagnostics.push(diagnostic);
    return diagnostics;
}
