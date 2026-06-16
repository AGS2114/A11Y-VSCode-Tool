"use strict";
/**
 * Accessibility Checker - Low color contrast
 *
 * Purpose:
 * Detects text with insufficient contrast against its background, which can
 * make content difficult to read for users with visual impairments. Ensures
 * compliance with WCAG contrast guidelines (minimum 4.5:1 for normal text)
 *
 * Detection strategy:
 * 1. Skips lines marked with TODO to avoid false positives
 * 2. Extracts inline style objects from JSX (style={{ ... }})
 * 3. Parses 'foreground color' (colour) and 'background color' (backgroundColour, defaults to white)
 * 4. Computes relative luminance of foreground and background colors
 * 5. Calculates contrast ratio and flags if below 4.5:1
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
exports.checkLowContrast = checkLowContrast;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const utils_1 = require("../utils");
function checkLowContrast(line, lineIndex, options, lines) {
    const diagnostics = [];
    // Skip lines explicitly marked as TODO for low contrast
    if (lines && lineIndex > 0) {
        const prevLine = lines[lineIndex - 1];
        if (/TODO:\s*Low contrast/i.test(prevLine))
            return diagnostics;
    }
    // Extract inline style object
    let styleMatch = line.match(/style\s*=\s*\{\{([^}]+)\}\}/);
    let styleContent = styleMatch ? styleMatch[1] : "";
    let styleMatchStart = styleMatch ? line.indexOf(styleMatch[0]) : -1;
    let styleMatchEnd = styleMatch ? styleMatchStart + styleMatch[0].length : -1;
    // Handle multi-line style objects
    if (!styleMatch && lines && /style\s*=\s*\{\{/.test(line)) {
        const openMatch = line.match(/style\s*=\s*\{\{/);
        if (openMatch) {
            styleMatchStart = line.indexOf(openMatch[0]);
            let collected = line.substring(styleMatchStart + openMatch[0].length);
            for (let i = lineIndex + 1; i < Math.min(lines.length, lineIndex + 30); i++) {
                const scanLine = lines[i];
                const closeIdx = scanLine.indexOf("}}");
                if (closeIdx !== -1) {
                    collected += " " + scanLine.substring(0, closeIdx);
                    styleMatchEnd = -1;
                    styleContent = collected;
                    break;
                }
                else {
                    collected += " " + scanLine;
                }
            }
        }
    }
    if (!styleContent)
        return diagnostics;
    // Extract foreground and background colours
    const colorMatch = styleContent.match(/color:\s*["']([^"']+)["']/);
    const bgMatch = styleContent.match(/backgroundColor:\s*["']([^"']+)["']/);
    if (!colorMatch)
        return diagnostics;
    const foreground = colorMatch[1].trim();
    const background = bgMatch ? bgMatch[1].trim() : "#ffffff";
    const fgColor = (0, utils_1.parseColor)(foreground);
    const bgColor = (0, utils_1.parseColor)(background);
    if (!fgColor || !bgColor)
        return diagnostics;
    // Compute contrast ratio
    const fgLuminance = (0, utils_1.calculateLuminance)(fgColor.r, fgColor.g, fgColor.b);
    const bgLuminance = (0, utils_1.calculateLuminance)(bgColor.r, bgColor.g, bgColor.b);
    const ratio = (0, utils_1.calculateContrastRatio)(fgLuminance, bgLuminance);
    // Flag low contrast
    if (ratio < 4.5) {
        const start = styleMatchStart >= 0 ? styleMatchStart : line.indexOf("style");
        const end = styleMatchEnd >= 0 ? styleMatchEnd : start + line.trim().length;
        const item = diagnosticsMessages_1.diagnosticsMessages["lowContrast"];
        const severity = options.severityOverrides?.["lowContrast"] ??
            (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["lowContrast"].severity);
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
