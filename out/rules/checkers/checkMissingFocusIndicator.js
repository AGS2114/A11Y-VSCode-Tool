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
exports.checkMissingFocusIndicator = checkMissingFocusIndicator;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkMissingFocusIndicator(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const outlineNoneRegex = /outline\s*:\s*(none|0)\s*[;,}]/gi;
    let match;
    while ((match = outlineNoneRegex.exec(line)) !== null) {
        const matchStart = match.index;
        const matchEnd = match.index + match[0].length;
        let hasFocusSelector = false;
        let ruleStartLine = lineIndex;
        let ruleStartCol = 0;
        for (let i = lineIndex; i >= Math.max(0, lineIndex - 10); i--) {
            const checkLine = lines[i];
            if (/:focus\b/i.test(checkLine)) {
                hasFocusSelector = true;
                ruleStartLine = i;
                const selectorMatch = checkLine.match(/^\s*/);
                ruleStartCol = selectorMatch ? selectorMatch[0].length : 0;
                break;
            }
            if (/\{/.test(checkLine)) {
                ruleStartLine = i;
                const beforeBrace = checkLine.substring(0, checkLine.indexOf("{"));
                const selectorMatch = beforeBrace.match(/^\s*/);
                ruleStartCol = selectorMatch ? selectorMatch[0].length : 0;
                break;
            }
            if (/\}/.test(checkLine) && i < lineIndex) {
                break;
            }
        }
        if (hasFocusSelector) {
            let hasAlternative = false;
            let ruleEndLine = lineIndex;
            let ruleEndCol = line.length;
            for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 10); i++) {
                if (/\}/.test(lines[i])) {
                    ruleEndLine = i;
                    const braceIndex = lines[i].indexOf("}");
                    ruleEndCol = braceIndex + 1;
                    break;
                }
            }
            for (let i = ruleStartLine; i <= ruleEndLine; i++) {
                const checkLine = lines[i];
                if (i === lineIndex)
                    continue;
                if (/border\s*:/i.test(checkLine) ||
                    /box-shadow\s*:/i.test(checkLine) ||
                    /background\s*:/i.test(checkLine) ||
                    /background-color\s*:/i.test(checkLine)) {
                    hasAlternative = true;
                    break;
                }
            }
            if (!hasAlternative) {
                const item = diagnosticsMessages_1.diagnosticsMessages["missingFocusIndicator"];
                const range = new vscode.Range(new vscode.Position(ruleStartLine, ruleStartCol), new vscode.Position(ruleEndLine, ruleEndCol));
                const severity = options.severityOverrides?.["missingFocusIndicator"] ??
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
    }
    const jsxOutlineRegex = /outline\s*:\s*["'](none|0)["']/gi;
    let jsxMatch;
    while ((jsxMatch = jsxOutlineRegex.exec(line)) !== null) {
        let isInStyleBlock = false;
        let styleStartLine = lineIndex;
        let styleStartCol = 0;
        for (let i = lineIndex; i >= Math.max(0, lineIndex - 5); i--) {
            const checkLine = lines[i];
            if (/style\s*=\s*\{\{/.test(checkLine)) {
                isInStyleBlock = true;
                styleStartLine = i;
                const styleMatch = checkLine.match(/style\s*=/);
                styleStartCol = styleMatch ? styleMatch.index : 0;
                break;
            }
            if (/\}\}/.test(checkLine) && i < lineIndex) {
                break;
            }
        }
        if (isInStyleBlock) {
            let styleEndLine = lineIndex;
            let styleEndCol = line.length;
            let foundEnd = false;
            for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 5); i++) {
                if (/\}\}/.test(lines[i])) {
                    styleEndLine = i;
                    const closingIndex = lines[i].indexOf("}}");
                    styleEndCol = closingIndex + 2;
                    foundEnd = true;
                    break;
                }
            }
            let styleContent = "";
            for (let i = styleStartLine; i <= styleEndLine; i++) {
                styleContent += lines[i] + " ";
            }
            const hasAlternative = /border\s*:/i.test(styleContent) ||
                /boxShadow\s*:/i.test(styleContent) ||
                /background\s*:/i.test(styleContent);
            if (!hasAlternative && foundEnd) {
                const item = diagnosticsMessages_1.diagnosticsMessages["missingFocusIndicator"];
                const range = new vscode.Range(new vscode.Position(styleStartLine, styleStartCol), new vscode.Position(styleEndLine, styleEndCol));
                const severity = options.severityOverrides?.["missingFocusIndicator"] ??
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
    }
    const tailwindRegex = /className\s*=\s*["']([^"']*)["']/g;
    let tailwindMatch;
    while ((tailwindMatch = tailwindRegex.exec(line)) !== null) {
        const classNames = tailwindMatch[1];
        if (/focus:outline-none/.test(classNames)) {
            const hasAlternative = /focus:ring/.test(classNames) ||
                /focus:border/.test(classNames) ||
                /focus:shadow/.test(classNames) ||
                /focus:bg-/.test(classNames);
            if (!hasAlternative) {
                const item = diagnosticsMessages_1.diagnosticsMessages["missingFocusIndicator"];
                const range = new vscode.Range(new vscode.Position(lineIndex, tailwindMatch.index), new vscode.Position(lineIndex, tailwindMatch.index + tailwindMatch[0].length));
                const severity = options.severityOverrides?.["missingFocusIndicator"] ??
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
    }
    return diagnostics;
}
