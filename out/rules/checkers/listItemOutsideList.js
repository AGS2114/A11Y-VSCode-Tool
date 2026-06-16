"use strict";
/**
 * Accessibility Checker - List items outside of lists
 *
 * Purpose:
 * Detects <li> elements that are not nested inside a valid list container
 * (<ul> or <ol>). Ensures proper semantic structure so that assistive
 * technologies can accurately convey list information
 *
 * Detection strategy:
 * 1. Scans each line for <li> elements
 * 2. Checks preceding lines for valid parent list containers
 * 3. Flags <li> elements without a proper container or that appear after
 *    a closed list
 * 4. Highlights the full <li> element for the VSCode diagnostic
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
exports.checkListItemOutsideList = checkListItemOutsideList;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkListItemOutsideList(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    // Skip lines without <li> elements
    if (!patterns_1.ElementPatterns.LIST_ITEM.test(line))
        return diagnostics;
    let match;
    while ((match = patterns_1.ElementPatterns.LIST_ITEM_GLOBAL.exec(line)) !== null) {
        const liStartLine = lineIndex;
        const liStartCol = match.index;
        let foundValidParent = false;
        let foundClosingList = false;
        // Look backward for valid list parent
        for (let i = lineIndex; i >= Math.max(0, lineIndex - 20); i--) {
            const prevLine = lines[i];
            if (patterns_1.ElementPatterns.LIST_CONTAINERS_CLOSE.test(prevLine) &&
                i < lineIndex) {
                foundClosingList = true;
                break;
            }
            if (patterns_1.ElementPatterns.LIST_CONTAINERS.test(prevLine)) {
                foundValidParent = true;
                break;
            }
            if (patterns_1.ElementPatterns.STRUCTURAL_CONTAINERS.test(prevLine) &&
                i < lineIndex) {
                break;
            }
        }
        if (!foundValidParent || foundClosingList) {
            // Determine end of <li> element for highlighting
            let liEndLine = lineIndex;
            let liEndCol = line.length;
            for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 20); i++) {
                const currentLine = lines[i];
                const closingMatch = currentLine.match(patterns_1.ElementPatterns.LIST_ITEM_CLOSE);
                if (closingMatch) {
                    liEndLine = i;
                    liEndCol = closingMatch.index + closingMatch[0].length;
                    break;
                }
            }
            const range = new vscode.Range(liStartLine, liStartCol, liEndLine, liEndCol);
            const item = diagnosticsMessages_1.diagnosticsMessages["listItemOutsideList"];
            const severity = options.severityOverrides?.["listItemOutsideList"] ??
                (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["listItemOutsideList"].severity);
            const diagnostic = new vscode.Diagnostic(range, item.message, severity);
            diagnostic.source = "A11y Assistant";
            diagnostic.code = item.criterion;
            if (severity === vscode.DiagnosticSeverity.Error) {
                diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
            }
            diagnostics.push(diagnostic);
        }
    }
    return diagnostics;
}
