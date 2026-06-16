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
exports.checkVideoWithoutCaptions = checkVideoWithoutCaptions;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("../../diagnosticsMessages");
function checkVideoWithoutCaptions(lines, lineIndex, options) {
    const diagnostics = [];
    const line = lines[lineIndex];
    const videoRegex = /<video\b/gi;
    let match;
    while ((match = videoRegex.exec(line)) !== null) {
        const videoStartLine = lineIndex;
        const videoStartCol = match.index;
        let videoEndLine = lineIndex;
        let videoEndCol = -1;
        let foundEnd = false;
        for (let i = lineIndex; i < lines.length && !foundEnd; i++) {
            const currentLine = lines[i];
            const closingMatch = currentLine.match(/<\/video>/i);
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
        let videoContent = "";
        for (let i = lineIndex; i <= videoEndLine; i++) {
            videoContent += lines[i] + "\n";
        }
        let hasCaptions = false;
        const trackRegex = /<track\b[^>]*>/gi;
        const trackMatches = videoContent.matchAll(trackRegex);
        for (const trackMatch of trackMatches) {
            const trackTag = trackMatch[0];
            const kindCaptionsRegex = /kind\s*=\s*["']captions["']/i;
            if (kindCaptionsRegex.test(trackTag)) {
                hasCaptions = true;
                break;
            }
        }
        if (!hasCaptions) {
            const item = diagnosticsMessages_1.diagnosticsMessages["videoWithoutCaptions"];
            const range = new vscode.Range(new vscode.Position(videoStartLine, videoStartCol), new vscode.Position(videoEndLine, videoEndCol));
            const severity = options.severityOverrides?.["videoWithoutCaptions"] ??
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
    return diagnostics;
}
