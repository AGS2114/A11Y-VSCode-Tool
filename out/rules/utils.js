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
exports.HEADING_TAILWIND_SIZE = exports.HEADING_PLACEHOLDERS = exports.VALID_ARIA_VALUES = exports.VALID_ARIA_ATTRIBUTES = void 0;
exports.severityFromString = severityFromString;
exports.createDiagnostic = createDiagnostic;
exports.parseColor = parseColor;
exports.calculateLuminance = calculateLuminance;
exports.calculateContrastRatio = calculateContrastRatio;
exports.rgbToHsl = rgbToHsl;
exports.hslToRgb = hslToRgb;
exports.rgbToHex = rgbToHex;
exports.adjustColorForContrast = adjustColorForContrast;
exports.extractColorFromLine = extractColorFromLine;
exports.extractColorLineFromBlock = extractColorLineFromBlock;
exports.describeColor = describeColor;
exports.removeAttributeFromTag = removeAttributeFromTag;
exports.findClosingTag = findClosingTag;
exports.stripTagsAndNormalise = stripTagsAndNormalise;
exports.findJsxEnd = findJsxEnd;
exports.isValidAriaAttribute = isValidAriaAttribute;
exports.isValidAriaValue = isValidAriaValue;
exports.getValidAriaValues = getValidAriaValues;
exports.collectsPersonalData = collectsPersonalData;
exports.suggestAutocompleteValue = suggestAutocompleteValue;
exports.charIndexToLineCol = charIndexToLineCol;
exports.extractDiagnosticText = extractDiagnosticText;
exports.isReactFile = isReactFile;
exports.guessAltTextFromImage = guessAltTextFromImage;
exports.hasExistingAlt = hasExistingAlt;
exports.replaceAltValue = replaceAltValue;
exports.tagNameEndIndex = tagNameEndIndex;
exports.findAttributeInsertPosition = findAttributeInsertPosition;
exports.findMultiLineTagInsertPosition = findMultiLineTagInsertPosition;
exports.getFullElementText = getFullElementText;
exports.findElementClosingLine = findElementClosingLine;
exports.generateUniqueId = generateUniqueId;
exports.isNavigationElement = isNavigationElement;
exports.isHeaderElement = isHeaderElement;
exports.isFooterElement = isFooterElement;
exports.isMainContentElement = isMainContentElement;
exports.suggestSemanticElement = suggestSemanticElement;
exports.inferButtonLabel = inferButtonLabel;
exports.looksLikeIconButton = looksLikeIconButton;
exports.suggestRoleFromHandlers = suggestRoleFromHandlers;
exports.extractEventHandlers = extractEventHandlers;
exports.replaceOutlineInCss = replaceOutlineInCss;
exports.insertAfterFocusOutlineNone = insertAfterFocusOutlineNone;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../diagnosticsMessages");
// ============================================================================
// DIAGNOSTIC CREATION UTILITIES
// ============================================================================
// Helper to map the string severity in diagnosticsMessages to the VSCode enum.
function severityFromString(s) {
    switch (s.toLowerCase()) {
        case "error":
            return vscode.DiagnosticSeverity.Error;
        case "info":
        case "information":
            return vscode.DiagnosticSeverity.Information;
        default:
            return vscode.DiagnosticSeverity.Warning;
    }
}
/// === consistent diagnostic creation with severity override === //
function createDiagnostic(key, lineIndex, start, end, options = {}) {
    const item = diagnosticsMessages_1.diagnosticsMessages[key];
    const range = new vscode.Range(lineIndex, start, lineIndex, end);
    const severity = options.severityOverrides?.[key] ?? severityFromString(item.severity);
    const diagnostic = new vscode.Diagnostic(range, item.message, severity);
    diagnostic.source = "A11y Assistant";
    diagnostic.code = item.criterion;
    if (severity === vscode.DiagnosticSeverity.Error) {
        diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
    }
    return diagnostic;
}
// === Parse a color string into RGB values === //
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
    // === RGB/RGBA colours === //
    const rgbMatch = color.match(/rgba?\((\d+),?\s*(\d+),?\s*(\d+)(?:,?\s*[\d.]+)?\)/);
    if (rgbMatch) {
        return {
            r: parseInt(rgbMatch[1]),
            g: parseInt(rgbMatch[2]),
            b: parseInt(rgbMatch[3]),
        };
    }
    // === Named colours === //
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
// === Calculates relative luminance of an RGB color === //
function calculateLuminance(r, g, b) {
    const rsRGB = r / 255;
    const gsRGB = g / 255;
    const bsRGB = b / 255;
    const rLinear = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
    const gLinear = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
    const bLinear = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);
    return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
}
// === Calculates contrast ratio between two luminance values === //
function calculateContrastRatio(l1, l2) {
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}
// === Converts an RGB color to HSL (h: 0-360, s: 0-1, l: 0-1) === //
function rgbToHsl(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const delta = max - min;
    if (delta === 0)
        return [0, 0, l];
    const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let h = 0;
    if (max === rn)
        h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn)
        h = ((bn - rn) / delta + 2) / 6;
    else
        h = ((rn - gn) / delta + 4) / 6;
    return [h * 360, s, l];
}
// === Converts HSL (h: 0-360, s: 0-1, l: 0-1) back to an RGBColor === //
function hslToRgb(h, s, l) {
    const hNorm = h / 360;
    if (s === 0) {
        const v = Math.round(l * 255);
        return { r: v, g: v, b: v };
    }
    const hue2rgb = (p, q, t) => {
        if (t < 0)
            t += 1;
        if (t > 1)
            t -= 1;
        if (t < 1 / 6)
            return p + (q - p) * 6 * t;
        if (t < 1 / 2)
            return q;
        if (t < 2 / 3)
            return p + (q - p) * (2 / 3 - t) * 6;
        return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return {
        r: Math.round(hue2rgb(p, q, hNorm + 1 / 3) * 255),
        g: Math.round(hue2rgb(p, q, hNorm) * 255),
        b: Math.round(hue2rgb(p, q, hNorm - 1 / 3) * 255),
    };
}
// === Converts an RGBColor to a CSS hex string (e.g. "#1a2b3c") === //
function rgbToHex(color) {
    return ("#" +
        [color.r, color.g, color.b]
            .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
            .join(""));
}
// === Returns the adjusted hex string and the contrast ratio it achieves === //
function adjustColorForContrast(colorToAdjust, against, targetRatio) {
    const bgLum = calculateLuminance(against.r, against.g, against.b);
    const [h, s, startL] = rgbToHsl(colorToAdjust.r, colorToAdjust.g, colorToAdjust.b);
    const shouldDarken = bgLum > 0.5;
    const step = 0.01;
    let l = startL;
    for (let i = 0; i < 100; i++) {
        l = shouldDarken ? l - step : l + step;
        l = Math.max(0, Math.min(1, l));
        const candidate = hslToRgb(h, s, l);
        const candidateLum = calculateLuminance(candidate.r, candidate.g, candidate.b);
        const ratio = calculateContrastRatio(candidateLum, bgLum);
        if (ratio >= targetRatio) {
            return { hex: rgbToHex(candidate), ratio };
        }
    }
    const fallback = shouldDarken
        ? { r: 0, g: 0, b: 0 }
        : { r: 255, g: 255, b: 255 };
    const fallbackLum = calculateLuminance(fallback.r, fallback.g, fallback.b);
    return {
        hex: rgbToHex(fallback),
        ratio: calculateContrastRatio(fallbackLum, bgLum),
    };
}
// === Extracts a color value from a single line of source code given an attribute name === //
function extractColorFromLine(lineText, attribute) {
    const pattern = new RegExp(`${attribute}\\s*:\\s*["']?([#a-zA-Z][\\w(),\\s%.-]*)["']?[;,}\\s]`, "i");
    const match = lineText.match(pattern);
    return match ? match[1].trim() : null;
}
// === Scans a block of lines around a center line to find a color value for a given attribute === //
function extractColorLineFromBlock(lines, centerLine, attribute, windowSize = 5) {
    const pattern = new RegExp(`${attribute}\\s*:\\s*["']?([#a-zA-Z][\\w(),\\s%.-]*)["']?[;,}\\s]`, "i");
    const start = Math.max(0, centerLine - windowSize);
    const end = Math.min(lines.length - 1, centerLine + windowSize);
    for (let i = start; i <= end; i++) {
        const match = lines[i].match(pattern);
        if (match) {
            return { value: match[1].trim(), lineIndex: i };
        }
    }
    return null;
}
// === Produces a human-readable description of a hex color for use in action labels === //
function describeColor(hex) {
    const lower = hex.toLowerCase();
    if (lower === "#000000" || lower === "#000")
        return `black (${lower})`;
    if (lower === "#ffffff" || lower === "#fff")
        return `white (${lower})`;
    // Rough hue labelling - good enough for action titles
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const max = Math.max(r, g, b);
    let hue = "gray";
    if (max > 30) {
        if (r === max && r > g + 30 && r > b + 30)
            hue = "red";
        else if (g === max && g > r + 30 && g > b + 30)
            hue = "green";
        else if (b === max && b > r + 30 && b > g + 30)
            hue = "blue";
        else if (r >= 200 && g >= 200 && b < 100)
            hue = "yellow";
        else if (r >= 180 && b >= 180 && g < 100)
            hue = "purple";
        else if (r >= 200 && g >= 100 && b < 80)
            hue = "orange";
        else if (r > 180 && g > 180 && b > 180)
            hue = "light gray";
        else if (r < 80 && g < 80 && b < 80)
            hue = "dark gray";
    }
    return `${hue} (${hex})`;
}
// ============================================================================
// TAG AND CONTENT PARSING UTILITIES
// ============================================================================
// === Removes all occurrences of a named attribute from a JSX/HTML tag      === //
// === string. Handles both syntaxes:                                         === //
// ===   HTML-style:  attr="value"  or  attr='value'                         === //
// ===   JSX-style:   attr={expr}   - brace-depth aware, so nested braces    === //
// ===   inside template literals (e.g. href={`/x/${id}`}) are handled       === //
// ===   correctly instead of being cut off at the first }.                   === //
function removeAttributeFromTag(text, attrName) {
    let result = "";
    let i = 0;
    while (i < text.length) {
        const remaining = text.slice(i);
        // Match the attribute name preceded by whitespace
        const attrPattern = new RegExp(`\\s+${attrName}\\s*=`, "i");
        const match = attrPattern.exec(remaining);
        if (!match) {
            result += remaining;
            break;
        }
        // Keep everything before this attribute
        result += remaining.slice(0, match.index);
        i += match.index + match[0].length;
        // i now points just after the `=`. Skip the value.
        if (i < text.length && text[i] === "{") {
            // JSX expression: walk forward tracking brace depth so nested braces
            // (e.g. ${...} inside a template literal) don't terminate us early.
            let depth = 1;
            i++;
            while (i < text.length && depth > 0) {
                if (text[i] === "{")
                    depth++;
                else if (text[i] === "}")
                    depth--;
                i++;
            }
        }
        else if (i < text.length && (text[i] === '"' || text[i] === "'")) {
            // Plain string value
            const quote = text[i];
            i++;
            while (i < text.length && text[i] !== quote)
                i++;
            i++; // skip closing quote
        }
    }
    return result;
}
// === Finds closing tag for an element, accounting for nesting === //
function findClosingTag(lines, startLine, startCol, tagName, maxLines = 100) {
    const openPattern = new RegExp(`<${tagName}\\b`, "gi");
    const closePattern = new RegExp(`</${tagName}>`, "gi");
    let depth = 0;
    for (let i = startLine; i < Math.min(lines.length, startLine + maxLines); i++) {
        const startPos = i === startLine ? startCol : 0;
        const lineContent = lines[i].substring(startPos);
        const opens = lineContent.match(openPattern);
        const closes = lineContent.match(closePattern);
        depth += opens ? opens.length : 0;
        depth -= closes ? closes.length : 0;
        if (depth < 0) {
            const closeIdx = lineContent.search(closePattern);
            if (closeIdx >= 0) {
                return {
                    line: i,
                    col: startPos + closeIdx + `</${tagName}>`.length,
                    found: true,
                };
            }
        }
    }
    return { line: startLine, col: startCol, found: false };
}
// === Strips both HTML tags and JSX expressions, normalise whitespace === //
function stripTagsAndNormalise(content) {
    return content
        .replace(/<[^>]+>/g, "")
        .replace(/\{[^}]*\}/g, "")
        .replace(/[\r\n\t]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}
// === Finds the position of the closing > for a JSX element starting at the given position, accounting for nesting and ignoring > inside strings and expressions === //
function findJsxEnd(document, startLine, startCol) {
    const lines = [];
    for (let i = startLine; i < document.lineCount; i++) {
        lines.push(document.lineAt(i).text);
    }
    const lineStartOffsets = [];
    let offset = 0;
    for (const line of lines) {
        lineStartOffsets.push(offset);
        offset += line.length + 1;
    }
    const fullText = lines.join("\n");
    const len = fullText.length;
    const scanStart = lineStartOffsets[0] + startCol;
    function offsetToLineCol(off) {
        let lo = 0;
        let hi = lineStartOffsets.length - 1;
        while (lo < hi) {
            const mid = Math.floor((lo + hi + 1) / 2);
            if (lineStartOffsets[mid] <= off) {
                lo = mid;
            }
            else {
                hi = mid - 1;
            }
        }
        return { line: startLine + lo, col: off - lineStartOffsets[lo] };
    }
    let depth = 0;
    let i = scanStart;
    while (i < len) {
        // Skip JSX block comments: {/* ... */}
        if (fullText[i] === "{" && fullText.slice(i, i + 4) === "{/*") {
            const end = fullText.indexOf("*/}", i + 3);
            i = end !== -1 ? end + 3 : len;
            continue;
        }
        // Skip HTML comments: <!-- ... -->
        if (fullText.slice(i, i + 4) === "<!--") {
            const end = fullText.indexOf("-->", i + 4);
            i = end !== -1 ? end + 3 : len;
            continue;
        }
        if (fullText[i] === "<") {
            // Closing tag: </Foo>
            if (fullText[i + 1] === "/") {
                const end = fullText.indexOf(">", i + 2);
                if (end === -1)
                    break;
                depth--;
                i = end + 1;
                if (depth <= 0) {
                    return offsetToLineCol(i - 1); // position of the closing >
                }
                continue;
            }
            // Skip if not followed by a letter (e.g. comparison operator)
            if (!/[A-Za-z]/.test(fullText[i + 1])) {
                i++;
                continue;
            }
            // Opening or self-closing tag - scan to its > accounting for
            // string and JSX expression attributes so > inside them is ignored
            let j = i + 1;
            let selfClosing = false;
            while (j < len) {
                if (fullText[j] === '"' || fullText[j] === "'") {
                    const quote = fullText[j];
                    j++;
                    while (j < len && fullText[j] !== quote)
                        j++;
                    j++;
                    continue;
                }
                if (fullText[j] === "{") {
                    let braceDepth = 1;
                    j++;
                    while (j < len && braceDepth > 0) {
                        if (fullText[j] === "{")
                            braceDepth++;
                        else if (fullText[j] === "}")
                            braceDepth--;
                        j++;
                    }
                    continue;
                }
                if (fullText[j] === "/" && fullText[j + 1] === ">") {
                    selfClosing = true;
                    j += 2;
                    break;
                }
                if (fullText[j] === ">") {
                    j++;
                    break;
                }
                j++;
            }
            if (!selfClosing) {
                depth++;
            }
            // If the very first tag was self-closing, we're done immediately
            if (selfClosing && depth === 0 && i === scanStart) {
                return offsetToLineCol(j - 1);
            }
            i = j;
            continue;
        }
        i++;
    }
    return null;
}
// ============================================================================
// ARIA VALIDATION UTILITIES
// ============================================================================
// === Valid ARIA attributes list === //
exports.VALID_ARIA_ATTRIBUTES = [
    "aria-label",
    "aria-labelledby",
    "aria-describedby",
    "aria-hidden",
    "aria-live",
    "aria-atomic",
    "aria-relevant",
    "aria-busy",
    "aria-controls",
    "aria-current",
    "aria-details",
    "aria-disabled",
    "aria-dropeffect",
    "aria-errormessage",
    "aria-expanded",
    "aria-flowto",
    "aria-grabbed",
    "aria-haspopup",
    "aria-invalid",
    "aria-keyshortcuts",
    "aria-level",
    "aria-modal",
    "aria-multiline",
    "aria-multiselectable",
    "aria-orientation",
    "aria-owns",
    "aria-placeholder",
    "aria-posinset",
    "aria-pressed",
    "aria-readonly",
    "aria-required",
    "aria-roledescription",
    "aria-selected",
    "aria-setsize",
    "aria-sort",
    "aria-valuemax",
    "aria-valuemin",
    "aria-valuenow",
    "aria-valuetext",
    "aria-checked",
    "aria-autocomplete",
];
// === Valid values for specific ARIA attributes === //
exports.VALID_ARIA_VALUES = {
    "aria-hidden": ["true", "false"],
    "aria-expanded": ["true", "false", "undefined"],
    "aria-pressed": ["true", "false", "mixed", "undefined"],
    "aria-checked": ["true", "false", "mixed", "undefined"],
    "aria-selected": ["true", "false", "undefined"],
    "aria-disabled": ["true", "false"],
    "aria-readonly": ["true", "false"],
    "aria-required": ["true", "false"],
    "aria-invalid": ["true", "false", "grammar", "spelling"],
    "aria-busy": ["true", "false"],
    "aria-grabbed": ["true", "false", "undefined"],
    "aria-modal": ["true", "false"],
    "aria-multiline": ["true", "false"],
    "aria-multiselectable": ["true", "false"],
    "aria-atomic": ["true", "false"],
    "aria-live": ["off", "polite", "assertive"],
    "aria-relevant": ["additions", "removals", "text", "all"],
    "aria-autocomplete": ["none", "inline", "list", "both"],
    "aria-current": ["page", "step", "location", "date", "time", "true", "false"],
    "aria-haspopup": [
        "true",
        "false",
        "menu",
        "listbox",
        "tree",
        "grid",
        "dialog",
    ],
    "aria-orientation": ["horizontal", "vertical", "undefined"],
    "aria-sort": ["ascending", "descending", "none", "other"],
    "aria-dropeffect": ["copy", "move", "link", "execute", "popup", "none"],
};
// === Checks if an ARIA attribute is valid === //
function isValidAriaAttribute(attrName) {
    return exports.VALID_ARIA_ATTRIBUTES.includes(attrName.toLowerCase());
}
// === Checks if an ARIA attribute value is valid === //
function isValidAriaValue(attrName, attrValue) {
    const validValues = exports.VALID_ARIA_VALUES[attrName.toLowerCase()];
    if (!validValues)
        return true;
    return validValues.includes(attrValue.toLowerCase());
}
// === Gets valid values for an ARIA attribute === //
function getValidAriaValues(attrName) {
    return exports.VALID_ARIA_VALUES[attrName.toLowerCase()] || null;
}
// ============================================================================
// FORM INPUT VALIDATION UTILITIES
// ============================================================================
// === Checks if input type collects personal data === //
function collectsPersonalData(inputType, name = "", id = "") {
    const type = inputType.toLowerCase();
    const nameId = (name + " " + id).toLowerCase();
    // Email inputs
    if (type === "email" || /email/.test(nameId))
        return true;
    // Phone inputs
    if (type === "tel" || /phone|tel/.test(nameId))
        return true;
    // Name inputs
    if (/name|first|last|given|family/.test(nameId))
        return true;
    // Address inputs
    if (/address|street|city|state|zip|postal|country/.test(nameId))
        return true;
    // Password inputs
    if (type === "password" || /password|pwd/.test(nameId))
        return true;
    // Credit card inputs
    if (/card|credit|ccv|cvv|cvc/.test(nameId))
        return true;
    // Username inputs
    if (/user|username|login/.test(nameId))
        return true;
    // Date of birth
    if (type === "date" && /birth|dob|age/.test(nameId))
        return true;
    return false;
}
// === Suggests appropriate autocomplete value based on input characteristics === //
function suggestAutocompleteValue(inputType, name = "", id = "") {
    const type = inputType.toLowerCase();
    const nameId = (name + " " + id).toLowerCase();
    // Email
    if (type === "email" || /email/.test(nameId))
        return "email";
    // Phone
    if (type === "tel" || /phone|tel/.test(nameId))
        return "tel";
    // Name fields
    if (/first.*name|given.*name/.test(nameId))
        return "given-name";
    if (/last.*name|family.*name|surname/.test(nameId))
        return "family-name";
    if (/full.*name|name/.test(nameId))
        return "name";
    // Address fields
    if (/street|address.*line.*1/.test(nameId))
        return "street-address";
    if (/address.*line.*2/.test(nameId))
        return "address-line2";
    if (/city/.test(nameId))
        return "address-level2";
    if (/state|province/.test(nameId))
        return "address-level1";
    if (/zip|postal/.test(nameId))
        return "postal-code";
    if (/country/.test(nameId))
        return "country-name";
    // Password fields
    if (type === "password") {
        if (/new|confirm/.test(nameId))
            return "new-password";
        if (/current|old/.test(nameId))
            return "current-password";
        return "current-password";
    }
    // Username
    if (/user|username|login/.test(nameId))
        return "username";
    // Credit card
    if (/card.*number|cc.*number/.test(nameId))
        return "cc-number";
    if (/card.*name|cc.*name/.test(nameId))
        return "cc-name";
    if (/expir|exp.*date/.test(nameId))
        return "cc-exp";
    if (/cvv|cvc|security.*code/.test(nameId))
        return "cc-csc";
    // Date of birth
    if (type === "date" && /birth|dob/.test(nameId))
        return "bday";
    // Organisation
    if (/company|organization/.test(nameId))
        return "organization";
    return null;
}
// ============================================================================
// LINE AND COLUMN CONVERSION UTILITIES
// ============================================================================
// === Converts absolute character position to line and column === //
function charIndexToLineCol(lines, charIndex) {
    let charCount = 0;
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const lineLength = lines[lineIdx].length + 1;
        if (charCount + lineLength > charIndex) {
            return {
                line: lineIdx,
                col: charIndex - charCount,
            };
        }
        charCount += lineLength;
    }
    return {
        line: lines.length - 1,
        col: lines[lines.length - 1].length,
    };
}
// ============================================================================
// FIXER UTILITY FUNCTIONS
// ============================================================================
// === Diagnostic Text Extraction === //
function extractDiagnosticText(document, diagnostic) {
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    let text = "";
    for (let i = startLine; i <= endLine; i++) {
        const line = document.lineAt(i);
        if (i === startLine && i === endLine) {
            text = line.text.substring(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            text += line.text.substring(diagnostic.range.start.character);
            text += "\n";
        }
        else if (i === endLine) {
            text += line.text.substring(0, diagnostic.range.end.character);
        }
        else {
            text += line.text;
            text += "\n";
        }
    }
    return text;
}
// === Heading Utilities === //
// === Placeholder text for each heading level, used by empty heading fixers === //
exports.HEADING_PLACEHOLDERS = {
    "1": "Main Heading",
    "2": "Section Heading",
    "3": "Subsection Heading",
    "4": "Minor Heading",
    "5": "Sub-heading",
    "6": "Detail Heading",
};
// === Tailwind size classes that visually approximate each heading level === //
exports.HEADING_TAILWIND_SIZE = {
    "1": "text-4xl",
    "2": "text-3xl",
    "3": "text-2xl",
    "4": "text-xl",
    "5": "text-lg",
    "6": "text-base",
};
// === Returns true if a file is likely a React/JSX file === //
function isReactFile(fileName) {
    return /\.(tsx|jsx|js)$/.test(fileName);
}
// === Image Alt Text Utilities === //
// === Guess the appropriate alt text based on image context, analyses className, src URL, and filename to determine image purpose === //
function guessAltTextFromImage(imgTag, src) {
    let altGuess = "Image description";
    const classMatch = imgTag.match(/(?:className|class)\s*=\s*["']([^"']+)["']/i);
    if (classMatch) {
        const classes = classMatch[1].toLowerCase();
        if (classes.includes("logo"))
            return "Company logo";
        if (classes.includes("avatar") ||
            classes.includes("profile") ||
            classes.includes("rounded-full")) {
            return "User profile picture";
        }
        if (classes.includes("icon"))
            return "Icon";
        if (classes.includes("banner") || classes.includes("hero"))
            return "Banner image";
        if (classes.includes("thumbnail"))
            return "Thumbnail image";
        if (classes.includes("background") || classes.includes("bg-"))
            return "Background image";
    }
    const urlPath = src.toLowerCase();
    if (urlPath.includes("unsplash") ||
        urlPath.includes("pexels") ||
        urlPath.includes("pixabay")) {
        return "Stock photo";
    }
    if (urlPath.includes("/avatar") || urlPath.includes("/profile"))
        return "Profile picture";
    if (urlPath.includes("/logo"))
        return "Logo";
    if (urlPath.includes("/icon"))
        return "Icon";
    if (urlPath.includes("/product"))
        return "Product image";
    if (urlPath.includes("/banner") || urlPath.includes("/hero"))
        return "Banner";
    const urlWithoutParams = src.split("?")[0];
    const filename = urlWithoutParams.split("/").pop()?.split(".")[0];
    if (filename && filename.length > 2) {
        altGuess = filename
            .replace(/[-_]/g, " ")
            .replace(/\d+/g, "")
            .replace(/photo/gi, "")
            .replace(/image/gi, "")
            .replace(/img/gi, "")
            .trim();
        if (altGuess.length > 3) {
            return altGuess.charAt(0).toUpperCase() + altGuess.slice(1);
        }
    }
    return "Image description";
}
// === Checks if an img tag string already has an alt attribute (either HTML or JSX style) === //
function hasExistingAlt(imgText) {
    return /\balt\s*=\s*(?:["'][^"']*["']|\{[^}]*\})/i.test(imgText);
}
// === Replaces the value of an existing alt attribute in an img tag string with a new value, preserving the original attribute style (HTML or JSX) === //
function replaceAltValue(imgText, newValue) {
    // HTML-style: alt="   " or alt='   '
    if (/\balt\s*=\s*["'][^"']*["']/i.test(imgText)) {
        return imgText.replace(/(\balt\s*=\s*["'])[^"']*["']/i, `$1${newValue}"`);
    }
    // JSX-style: alt={"   "} or alt={"   " as SomeType}
    if (/\balt\s*=\s*\{[^}]*\}/i.test(imgText)) {
        return imgText.replace(/(\balt\s*=\s*\{)[^}]*\}/i, `$1"${newValue}"}`);
    }
    return imgText;
}
// === Attribute Insertion Utilities === //
// === Returns the index immediately after the tag name in an HTML/JSX opening tag === //
function tagNameEndIndex(tagText) {
    const match = tagText.match(/^<[a-zA-Z][a-zA-Z0-9]*/);
    return match ? match[0].length : tagText.indexOf(">");
}
// === Finds the index to insert a new attribute into an HTML/JSX opening tag, accounting for existing attributes, string literals, and nested expressions === //
function findAttributeInsertPosition(tagText) {
    let depth = 0;
    let inString = false;
    let stringChar = "";
    for (let i = 0; i < tagText.length; i++) {
        const char = tagText[i];
        const prev = i > 0 ? tagText[i - 1] : "";
        // Track string literals so braces inside "..." or '...' are ignored
        if ((char === '"' || char === "'" || char === "`") && prev !== "\\") {
            if (!inString) {
                inString = true;
                stringChar = char;
            }
            else if (char === stringChar) {
                inString = false;
                stringChar = "";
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
            // Self-closing: insert before the /
            if (i > 0 && tagText[i - 1] === "/") {
                return i - 1;
            }
            return i;
        }
    }
    return tagText.length;
}
// === Finds the document Position to insert an attribute into an opening tag that may span multiple lines === //
function findMultiLineTagInsertPosition(document, startLine) {
    let depth = 0;
    let inString = false;
    let stringChar = "";
    const maxLine = Math.min(document.lineCount - 1, startLine + 20);
    for (let lineIdx = startLine; lineIdx <= maxLine; lineIdx++) {
        const text = document.lineAt(lineIdx).text;
        for (let col = 0; col < text.length; col++) {
            const char = text[col];
            const prev = col > 0 ? text[col - 1] : "";
            if ((char === '"' || char === "'" || char === "`") && prev !== "\\") {
                if (!inString) {
                    inString = true;
                    stringChar = char;
                }
                else if (char === stringChar) {
                    inString = false;
                    stringChar = "";
                }
                continue;
            }
            if (inString) {
                continue;
            }
            if (char === "{") {
                depth++;
            }
            else if (char === "}") {
                depth--;
            }
            else if (char === ">" && depth === 0) {
                // Self-closing `/>` - insert before the `/`
                if (col > 0 && text[col - 1] === "/") {
                    return new vscode.Position(lineIdx, col - 1);
                }
                // Regular closing `>` - insert just before it
                return new vscode.Position(lineIdx, col);
            }
        }
    }
    // Fallback: end of the start line (should rarely be reached)
    return new vscode.Position(startLine, document.lineAt(startLine).text.trimEnd().length);
}
// === Full Element Text Extraction === //
// === Builds the full text of an element from the diagnostic range (col 0 to end of last line), returning both the text and the Range === //
function getFullElementText(document, diagnostic) {
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    let fullText = "";
    for (let i = startLine; i <= endLine; i++) {
        fullText += document.lineAt(i).text;
        if (i < endLine)
            fullText += "\n";
    }
    const fullRange = new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).text.length);
    return { fullText, fullRange };
}
// === Searches forward from startLine for the closing tag of the given element name. Returns the line index of the first match, or -1 if not found within the search window === //
function findElementClosingLine(document, startLine, tagName, maxLines = 30) {
    const closePattern = new RegExp(`</${tagName}>`, "i");
    for (let i = startLine; i < Math.min(document.lineCount, startLine + maxLines); i++) {
        if (closePattern.test(document.lineAt(i).text)) {
            return i;
        }
    }
    return -1;
}
// === Unique ID Generation === //
// === Generates a unique ID by appending a number to the base ID === //
function generateUniqueId(baseId, existingIds) {
    let counter = 1;
    let newId = `${baseId}-${counter}`;
    while (existingIds.has(newId)) {
        counter++;
        newId = `${baseId}-${counter}`;
    }
    return newId;
}
// === Element Purpose Detection === //
// === Detects if an element's className suggests it's navigation === //
function isNavigationElement(className) {
    const classLower = className.toLowerCase();
    return /\b(nav|navigation|menu|navbar|topbar|menubar)\b/.test(classLower);
}
// === Detects if an element's className suggests it's a header === //
function isHeaderElement(className) {
    const classLower = className.toLowerCase();
    return /\b(header|top|masthead|page-header|site-header)\b/.test(classLower);
}
// === Detects if an element's className suggests it's a footer === //
function isFooterElement(className) {
    const classLower = className.toLowerCase();
    return /\b(footer|bottom|page-footer|site-footer)\b/.test(classLower);
}
// === Detects if an element's className suggests it's main content === //
function isMainContentElement(className) {
    const classLower = className.toLowerCase();
    return /\b(main|primary|content|main-content|primary-content)\b/.test(classLower);
}
// === Suggests appropriate semantic HTML element based on className and content === //
function suggestSemanticElement(className, innerContent, linkCount = 0) {
    // Navigation takes priority if there are multiple links
    if (linkCount >= 3 || (linkCount >= 2 && isNavigationElement(className))) {
        return "nav";
    }
    if (isHeaderElement(className))
        return "header";
    if (isFooterElement(className))
        return "footer";
    if (isMainContentElement(className))
        return "main";
    // Check for aside/sidebar
    if (/\b(aside|sidebar|side-bar)\b/i.test(className))
        return "aside";
    // Check for article
    if (/<time\b/.test(innerContent) ||
        /\b(article|post|blog|story)\b/i.test(className)) {
        return "article";
    }
    // Check for section
    if (/\b(section)\b/i.test(className))
        return "section";
    return null;
}
// === Button Label Utilities === //
// === Maps class keyword segments to human-readable button labels === //
const CLASS_LABEL_MAP = [
    [/\bsubmit\b/, "Submit"],
    [/\bclose\b/, "Close"],
    [/\bcancel\b/, "Cancel"],
    [/\bdelete\b/, "Delete"],
    [/\bedit\b/, "Edit"],
    [/\bsave\b/, "Save"],
    [/\bsearch\b/, "Search"],
    [/\bmenu\b/, "Menu"],
    [/\badd\b/, "Add"],
    [/\bremove\b/, "Remove"],
];
// === Infers a human-readable label for a button from its attributes === //
function inferButtonLabel(tagText) {
    const typeMatch = tagText.match(/\btype\s*=\s*["']([^"']+)["']/i);
    if (typeMatch && typeMatch[1].toLowerCase() === "submit") {
        return "Submit";
    }
    const classMatch = tagText.match(/(?:className|class)\s*=\s*["']([^"']+)["']/i);
    if (classMatch) {
        const classes = classMatch[1].toLowerCase();
        for (const [pattern, label] of CLASS_LABEL_MAP) {
            if (pattern.test(classes)) {
                return label;
            }
        }
    }
    return "Button";
}
// === Returns true if the button appears to be icon-only  === //
function looksLikeIconButton(tagText) {
    return /<svg\b/i.test(tagText) || /<img\b/i.test(tagText);
}
// === Role Suggestion Utilities === //
// === Suggests appropriate ARIA role based on event handlers === //
function suggestRoleFromHandlers(handlers) {
    const combined = handlers.join(" ").toLowerCase();
    // Button-like behaviour (onClick, onSubmit)
    if (/onclick|onsubmit/.test(combined)) {
        return "button";
    }
    // Link-like behaviour (usually with onKeyPress for Enter key)
    if (/onkeypress/.test(combined) && !/(onclick|onsubmit)/.test(combined)) {
        return "link";
    }
    // Default interactive element
    return "button";
}
// === Extracts event handler names from a tag === //
function extractEventHandlers(tagContent) {
    const handlers = [];
    const handlerPattern = /\bon[A-Z][a-zA-Z]+\s*=/g;
    let match;
    while ((match = handlerPattern.exec(tagContent)) !== null) {
        handlers.push(match[0].replace(/\s*=$/, ""));
    }
    return handlers;
}
// ============================================================================
// Focus Indicator Utilities
// ============================================================================
// === Replaces `outline: none` or `outline: 0` declarations in a CSS string with a provided replacement, preserving surrounding whitespace and semicolons === //
function replaceOutlineInCss(cssText, replacement) {
    return cssText.replace(/[ \t]*outline\s*:\s*(?:none|0)\s*;?[ \t]*/gm, replacement);
}
// === Inserts additional classes into a class attribute string immediately after `focus:outline-none`, preserving the original class structure === //
function insertAfterFocusOutlineNone(classAttrText, extraClasses) {
    return classAttrText.replace(/(\bfocus:outline-none\b)/, `$1 ${extraClasses}`);
}
