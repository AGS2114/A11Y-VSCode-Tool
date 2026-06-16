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
exports.checkLowContrast = checkLowContrast;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkLowContrast(line, lineIndex, options) {
    const diagnostics = [];
    const styleMatch = line.match(/style\s*=\s*\{\{([^}]+)\}\}/);
    if (!styleMatch)
        return diagnostics;
    const styleContent = styleMatch[1];
    const colorMatch = styleContent.match(/color:\s*["']([^"']+)["']/);
    const bgMatch = styleContent.match(/backgroundColor:\s*["']([^"']+)["']/);
    if (!colorMatch || !bgMatch)
        return diagnostics;
    const foreground = colorMatch[1].trim();
    const background = bgMatch[1].trim();
    const fgColor = parseColor(foreground);
    const bgColor = parseColor(background);
    if (!fgColor || !bgColor)
        return diagnostics;
    const fgLuminance = luminance(fgColor.r, fgColor.g, fgColor.b);
    const bgLuminance = luminance(bgColor.r, bgColor.g, bgColor.b);
    const ratio = contrastRatio(fgLuminance, bgLuminance);
    if (ratio < 4.5) {
        const start = line.indexOf(styleMatch[0]);
        const end = start + styleMatch[0].length;
        const item = diagnosticsMessages_1.diagnosticsMessages["lowContrast"];
        const severity = options.severityOverrides?.["lowContrast"] ??
            vscode.DiagnosticSeverity.Warning;
        const diagnostic = new vscode.Diagnostic(new vscode.Range(lineIndex, start, lineIndex, end), `${item.message} (ratio: ${ratio.toFixed(2)}:1, minimum 4.5:1)`, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        if (severity === vscode.DiagnosticSeverity.Error) {
            diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
        }
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
