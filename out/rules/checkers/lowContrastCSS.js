"use strict";
/**
 * Accessibility Checker - Low contrast in CSS
 *
 * Purpose:
 * Detects CSS rules where the text color and background color have insufficient
 * contrast. Ensures adherence to WCAG guidelines (minimum 4.5:1 for normal text)
 *
 * Detection strategy:
 * 1. Skips lines marked with TODO for low contrast
 * 2. Looks for `color:` declarations within CSS rules
 * 3. Searches nearby lines in the same CSS rule for `background-color` or `background`
 * 4. Computes luminance of foreground and background colors and calculates contrast ratio
 * 5. Flags any declaration where the ratio is below 4.5:1
 */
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
exports.checkLowContrastCSS = checkLowContrastCSS;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const utils_1 = require("../utils");
function checkLowContrastCSS(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    // Skip lines explicitly marked as TODO
    if (lineIndex > 0 && /TODO:\s*Low contrast/i.test(lines[lineIndex - 1])) {
        return diagnostics;
    }
    // Look for a color declaration on this line
    const colorMatch = line.match(/^\s*color:\s*([^;]+);/);
    if (!colorMatch)
        return diagnostics;
    const colorValue = colorMatch[1].trim();
    const colorStart = line.indexOf("color:");
    const colorEnd = line.indexOf(";", colorStart) + 1;
    // Find the CSS rule start
    let bgValue = null;
    let withinRule = false;
    let ruleStartLine = lineIndex;
    let ruleEndLine = lineIndex;
    for (let i = lineIndex; i >= Math.max(0, lineIndex - 15); i--) {
        const scanLine = lines[i];
        if (/\{/.test(scanLine)) {
            ruleStartLine = i;
            withinRule = true;
            break;
        }
        if (/\}/.test(scanLine))
            break;
    }
    if (!withinRule)
        return diagnostics;
    // Search for a 'background-color' declaration within the same rule
    for (let i = ruleStartLine; i <= Math.min(lines.length - 1, ruleStartLine + 20); i++) {
        const scanLine = lines[i];
        const bgMatch = scanLine.match(/^\s*background(?:-color)?:\s*([^;]+);/);
        if (bgMatch && !bgValue)
            bgValue = bgMatch[1].trim();
        if (/\}/.test(scanLine)) {
            ruleEndLine = i;
            break;
        }
    }
    if (!bgValue)
        return diagnostics;
    // Parse colors and calculate contrast ratio
    const fgColor = (0, utils_1.parseColor)(colorValue);
    const bgColor = (0, utils_1.parseColor)(bgValue);
    if (!fgColor || !bgColor)
        return diagnostics;
    const fgLuminance = (0, utils_1.calculateLuminance)(fgColor.r, fgColor.g, fgColor.b);
    const bgLuminance = (0, utils_1.calculateLuminance)(bgColor.r, bgColor.g, bgColor.b);
    const ratio = (0, utils_1.calculateContrastRatio)(fgLuminance, bgLuminance);
    // Flag low contrast
    if (ratio < 4.5) {
        const item = diagnosticsMessages_1.diagnosticsMessages["lowContrast"];
        const severity = options.severityOverrides?.["lowContrast"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["lowContrast"].severity);
        const diagnostic = new vscode.Diagnostic(new vscode.Range(lineIndex, colorStart, lineIndex, colorEnd), `${item.message} (ratio: ${ratio.toFixed(2)}:1, minimum 4.5:1). Background: ${bgValue}`, severity);
        diagnostic.source = "A11y Assistant";
        diagnostic.code = item.criterion;
        if (severity === vscode.DiagnosticSeverity.Error) {
            diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
        }
        diagnostics.push(diagnostic);
    }
    return diagnostics;
}
