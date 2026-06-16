"use strict";
/**
 * Accessibility Checker - Submit Button Outside Form
 *
 * Purpose:
 * Detects `button` or `input[type="submit"]` elements that are not nested
 * within a `<form>` element. Submit buttons outside forms are inaccessible
 * to assistive technologies and break expected form submission behaviour
 *
 * Detection strategy:
 * 1. Identifies `<button>` or `<input>` elements on the current line
 * 2. Checks if the element has type="submit"
 * 3. Searches upward in the document to see if it is inside a `<form>`
 * 4. For non-self-closing buttons, finds the closing `</button>` tag
 * 5. Creates a diagnostic covering the full element if it is outside a form
 * 6. Uses default severity, with optional overrides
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
exports.checkSubmitButtonOutsideForm = checkSubmitButtonOutsideForm;
const vscode = __importStar(require("vscode"));
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkSubmitButtonOutsideForm(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const buttonMatch = line.match(patterns_1.ElementPatterns.BUTTON);
    const inputMatch = line.match(patterns_1.ElementPatterns.INPUT);
    if (!buttonMatch && !inputMatch) {
        return diagnostics;
    }
    const elementType = buttonMatch ? "button" : "input";
    let openingTag = line;
    let openingEndLine = lineIndex;
    if (!patterns_1.AttributePatterns.CLOSING_BRACKET.test(line)) {
        for (let i = lineIndex + 1; i < lines.length; i++) {
            openingTag += "\n" + lines[i];
            openingEndLine = i;
            if (patterns_1.AttributePatterns.CLOSING_BRACKET.test(lines[i]))
                break;
        }
    }
    if (!patterns_1.AttributePatterns.TYPE_SUBMIT.test(openingTag)) {
        return diagnostics;
    }
    let insideForm = false;
    for (let i = lineIndex - 1; i >= 0; i--) {
        const currentLine = lines[i];
        if (patterns_1.ElementPatterns.FORM_CLOSE.test(currentLine)) {
            break;
        }
        if (patterns_1.ElementPatterns.FORM.test(currentLine)) {
            insideForm = true;
            break;
        }
    }
    if (insideForm) {
        return diagnostics;
    }
    let endLine = openingEndLine;
    const isSelfClosing = patterns_1.TagParser.isSelfClosing(openingTag) || elementType === "input";
    if (!isSelfClosing && elementType === "button") {
        endLine = patterns_1.TagParser.findClosingTag(lines, lineIndex, "button", patterns_1.ElementPatterns.BUTTON, patterns_1.ElementPatterns.BUTTON_CLOSE);
    }
    const diagnostic = (0, utils_1.createDiagnostic)("submitButtonOutsideForm", lineIndex, 0, lines[endLine].length, options);
    diagnostic.range = new vscode.Range(lineIndex, 0, endLine, lines[endLine].length);
    diagnostics.push(diagnostic);
    return diagnostics;
}
