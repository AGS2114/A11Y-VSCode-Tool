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
exports.checkLowContrastCSS = checkLowContrastCSS;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkLowContrastCSS(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const colorMatch = line.match(/^\s*color:\s*([^;]+);/);
    if (!colorMatch)
        return diagnostics;
    const colorValue = colorMatch[1].trim();
    const colorStart = line.indexOf("color:");
    const colorEnd = line.indexOf(";", colorStart) + 1;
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
        if (/\}/.test(scanLine)) {
            break;
        }
    }
    if (!withinRule)
        return diagnostics;
    for (let i = ruleStartLine; i <= Math.min(lines.length - 1, ruleStartLine + 20); i++) {
        const scanLine = lines[i];
        const bgMatch = scanLine.match(/^\s*background(?:-color)?:\s*([^;]+);/);
        if (bgMatch && !bgValue) {
            bgValue = bgMatch[1].trim();
        }
        if (/\}/.test(scanLine)) {
            ruleEndLine = i;
            break;
        }
    }
    if (!bgValue)
        return diagnostics;
    const fgColor = parseColor(colorValue);
    const bgColor = parseColor(bgValue);
    if (!fgColor || !bgColor)
        return diagnostics;
    const fgLuminance = luminance(fgColor.r, fgColor.g, fgColor.b);
    const bgLuminance = luminance(bgColor.r, bgColor.g, bgColor.b);
    const ratio = contrastRatio(fgLuminance, bgLuminance);
    if (ratio < 4.5) {
        const item = diagnosticsMessages_1.diagnosticsMessages["lowContrast"];
        const severity = options.severityOverrides?.["lowContrast"] ??
            vscode.DiagnosticSeverity.Warning;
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
function parseColor(color) {
    color = color.trim();
    if (color.startsWith("var(") || color.startsWith("color-mix(")) {
        return null;
    }
    if (color.startsWith("#")) {
        const hex = color.slice(1);
        if (hex.length === 3) {
            return {
                r: parseInt(hex[0] + hex[0], 16),
                g: parseInt(hex[1] + hex[1], 16),
                b: parseInt(hex[2] + hex[2], 16),
            };
        }
        else if (hex.length === 6) {
            return {
                r: parseInt(hex.slice(0, 2), 16),
                g: parseInt(hex.slice(2, 4), 16),
                b: parseInt(hex.slice(4, 6), 16),
            };
        }
    }
    const rgbMatch = color.match(/rgba?\((\d+),?\s*(\d+),?\s*(\d+)(?:,?\s*[\d.]+)?\)/);
    if (rgbMatch) {
        return {
            r: parseInt(rgbMatch[1]),
            g: parseInt(rgbMatch[2]),
            b: parseInt(rgbMatch[3]),
        };
    }
    const namedColors = {
        white: { r: 255, g: 255, b: 255 },
        black: { r: 0, g: 0, b: 0 },
        red: { r: 255, g: 0, b: 0 },
        green: { r: 0, g: 128, b: 0 },
        blue: { r: 0, g: 0, b: 255 },
        yellow: { r: 255, g: 255, b: 0 },
        cyan: { r: 0, g: 255, b: 255 },
        magenta: { r: 255, g: 0, b: 255 },
        gray: { r: 128, g: 128, b: 128 },
        grey: { r: 128, g: 128, b: 128 },
        silver: { r: 192, g: 192, b: 192 },
        darkgray: { r: 169, g: 169, b: 169 },
        darkgrey: { r: 169, g: 169, b: 169 },
        lightgray: { r: 211, g: 211, b: 211 },
        lightgrey: { r: 211, g: 211, b: 211 },
        maroon: { r: 128, g: 0, b: 0 },
        olive: { r: 128, g: 128, b: 0 },
        lime: { r: 0, g: 255, b: 0 },
        aqua: { r: 0, g: 255, b: 255 },
        teal: { r: 0, g: 128, b: 128 },
        navy: { r: 0, g: 0, b: 128 },
        fuchsia: { r: 255, g: 0, b: 255 },
        purple: { r: 128, g: 0, b: 128 },
        orange: { r: 255, g: 165, b: 0 },
        pink: { r: 255, g: 192, b: 203 },
        lightblue: { r: 173, g: 216, b: 230 },
        lightgreen: { r: 144, g: 238, b: 144 },
        lightyellow: { r: 255, g: 255, b: 224 },
        darkblue: { r: 0, g: 0, b: 139 },
        darkgreen: { r: 0, g: 100, b: 0 },
        darkred: { r: 139, g: 0, b: 0 },
    };
    const colorLower = color.toLowerCase();
    if (namedColors[colorLower]) {
        return namedColors[colorLower];
    }
    return null;
}
function luminance(r, g, b) {
    const rsRGB = r / 255;
    const gsRGB = g / 255;
    const bsRGB = b / 255;
    const rLinear = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
    const gLinear = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
    const bLinear = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);
    return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
}
function contrastRatio(l1, l2) {
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}
