"use strict";
/**
 * Accessibility Checker - Video Without Captions
 *
 * Purpose:
 * Detects video elements that lack captions. Videos without captions are
 * inaccessible to users who are deaf or hard of hearing.
 *
 * Detection strategy:
 * 1. Identify video elements using `ElementPatterns.VIDEO` regex
 * 2. Collect the full video tag content, handling multiline and nested elements
 * 3. Check for the presence of <track> elements with kind="captions"
 * 4. If no captions track is found, create a diagnostic covering the video
 *    element with default severity or overrides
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
exports.checkVideoWithoutCaptions = checkVideoWithoutCaptions;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
const patterns_1 = require("../patterns");
const utils_1 = require("../utils");
function checkVideoWithoutCaptions(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const videoRegex = new RegExp(patterns_1.ElementPatterns.VIDEO.source, "gi");
    let match;
    // Search for video elements in the current line
    while ((match = videoRegex.exec(line)) !== null) {
        const videoStartLine = lineIndex;
        const videoStartCol = match.index;
        let videoEndLine = lineIndex;
        let videoEndCol = -1;
        let foundEnd = false;
        let isSelfClosing = false;
        // Search forward for either a self-closing /> or the closing </video> tag,
        // accounting for multiline and nested elements.
        let accumulatedTag = "";
        for (let i = lineIndex; i < lines.length && !foundEnd; i++) {
            const searchStart = i === lineIndex ? videoStartCol : 0;
            accumulatedTag += lines[i].slice(searchStart) + " ";
            // Check for self-closing before a plain > to correctly identify <video ... />
            const selfCloseIdx = accumulatedTag.indexOf("/>");
            const openEndIdx = accumulatedTag.search(/(?<!\/)>/);
            if (selfCloseIdx !== -1 &&
                (openEndIdx === -1 || selfCloseIdx <= openEndIdx)) {
                // Self-closing video tag - locate the /> position in the actual source line
                const lineText = lines[i];
                const searchFrom = i === lineIndex ? videoStartCol : 0;
                const colInLine = lineText.indexOf("/>", searchFrom);
                videoEndLine = i;
                videoEndCol = colInLine !== -1 ? colInLine + 2 : lineText.length;
                isSelfClosing = true;
                foundEnd = true;
                break;
            }
            const closingMatch = lines[i].match(patterns_1.ElementPatterns.VIDEO_CLOSE);
            if (closingMatch) {
                videoEndLine = i;
                videoEndCol = closingMatch.index + closingMatch[0].length;
                foundEnd = true;
                break;
            }
            if (i - lineIndex > 100) {
                break;
            }
        }
        if (!foundEnd) {
            continue;
        }
        // Collect the full video tag content for caption detection
        let videoContent = "";
        for (let i = lineIndex; i <= videoEndLine; i++) {
            videoContent += lines[i] + " ";
        }
        // Self-closing video tags can never contain a <track kind="captions"> child
        let hasCaptions = false;
        if (!isSelfClosing) {
            const trackRegex = /<track\b[^>]*>/gi;
            const trackMatches = videoContent.matchAll(trackRegex);
            for (const trackMatch of trackMatches) {
                const trackTag = trackMatch[0];
                if (patterns_1.AttributePatterns.TRACK_KIND_CAPTIONS.test(trackTag)) {
                    hasCaptions = true;
                    break;
                }
            }
        }
        // If no captions track is found, create a diagnostic for the video element
        if (!hasCaptions) {
            const item = diagnosticsMessages_1.diagnosticsMessages["videoWithoutCaptions"];
            const range = new vscode.Range(new vscode.Position(videoStartLine, videoStartCol), new vscode.Position(videoEndLine, videoEndCol));
            const severity = options.severityOverrides?.["videoWithoutCaptions"] ??
                (0, utils_1.severityFromString)(diagnosticsMessages_1.diagnosticsMessages["videoWithoutCaptions"].severity);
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
