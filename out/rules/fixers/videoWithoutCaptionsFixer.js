"use strict";
/**
 * Accessibility Fixer - Video Without Captions
 *
 * Purpose:
 * Provides code actions to fix <video> elements that are missing a <track kind="captions">
 * child element. Videos without captions are inaccessible to users who are deaf or
 * hard of hearing, and also benefit users in sound-sensitive environments.
 *
 * Fix strategy:
 * 1. Collects the full video element text across the diagnostic range
 * 2. Derives a base filename from the video's src attribute to use as the caption
 *    file name stem (e.g. /videos/intro.mp4 → "intro-captions.vtt")
 * 3. Detects whether the element is self-closing (<video ... />) so buildNewText can
 *    rewrite it as a proper paired tag before inserting <track> children - a self-closing
 *    tag cannot have children, so inserting inside it would produce malformed output
 * 4. Uses the correct React (srcLang, default={true}) vs HTML (srclang, default) attribute
 *    names based on the file extension
 * 5. Offers three fix options:
 *    - Add a single English captions track
 *    - Add tracks for both English and Spanish
 *    - Add a subtitles track (for translated content rather than same-language captions)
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
exports.createVideoCaptionsActions = createVideoCaptionsActions;
const vscode = __importStar(require("vscode"));
function createVideoCaptionsActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full video element text so src, self-closing status, and
    // existing </video> can all be detected before building replacements
    let fullVideoText = "";
    for (let i = startLine; i <= endLine; i++) {
        fullVideoText += document.lineAt(i).text;
        if (i < endLine)
            fullVideoText += "\n";
    }
    const videoRange = new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).text.length);
    // Extracts the base filename from the src attribute to use as the .vtt file name stem
    const srcMatch = fullVideoText.match(/src\s*=\s*["']([^"']+)["']/i);
    const videoSrc = srcMatch ? srcMatch[1] : "video";
    const videoName = videoSrc.split("/").pop()?.split(".")[0] || "video";
    const indent = document.lineAt(startLine).text.match(/^\s*/)?.[0] ?? "";
    const innerIndent = indent;
    // Uses React attribute names in .tsx/.jsx files and HTML attribute names otherwise
    const isReactFile = document.fileName.endsWith(".tsx") || document.fileName.endsWith(".jsx");
    const srcLangAttr = isReactFile ? "srcLang" : "srclang";
    const defaultAttr = isReactFile ? "default={true}" : "default";
    const closingVideoMatch = fullVideoText.match(/<\/video>/i);
    // Detects self-closing video tags (<video ... />) so buildNewText can rewrite them
    // as paired tags before inserting children - self-closing elements cannot have children
    const isSelfClosing = !closingVideoMatch && /\/\s*>/.test(fullVideoText);
    // Builds the replacement video element text with the provided track lines inserted
    // at the correct position relative to the closing </video> tag
    function buildNewText(trackLines) {
        if (closingVideoMatch) {
            // Already a paired tag - insert tracks immediately before </video>
            return fullVideoText.replace(/<\/video>/i, `\n${trackLines}${indent}</video>`);
        }
        if (isSelfClosing) {
            // Strips the self-closing /> and rewrites as a proper paired tag so the
            // <track> children can be inserted as valid child elements
            return fullVideoText.replace(/(<video\b[^>]*?)\s*\/\s*>/i, `$1>\n${trackLines}${indent}</video>`);
        }
        // Fallback: open tag without a closing tag - converts to paired tag
        return fullVideoText.replace(/(<video\b[^>]*?)>/i, `$1>\n${trackLines}${indent}</video>`);
    }
    // Action 1 - Add a single English captions track (preferred fix for most videos)
    const addTrackAction = new vscode.CodeAction("Add <track> element for captions", vscode.CodeActionKind.QuickFix);
    addTrackAction.diagnostics = [diagnostic];
    addTrackAction.isPreferred = true;
    addTrackAction.edit = new vscode.WorkspaceEdit();
    const singleTrack = `${innerIndent}<track kind="captions" src="${videoName}-captions.vtt" ${srcLangAttr}="en" label="English" ${defaultAttr} />`;
    addTrackAction.edit.replace(document.uri, videoRange, buildNewText(singleTrack));
    actions.push(addTrackAction);
    // Action 2 - Add captions tracks for both English and Spanish
    const addMultiTrackAction = new vscode.CodeAction("Add <track> elements for multiple languages", vscode.CodeActionKind.QuickFix);
    addMultiTrackAction.diagnostics = [diagnostic];
    addMultiTrackAction.edit = new vscode.WorkspaceEdit();
    const multiTrack = `${innerIndent}<track kind="captions" src="${videoName}-en.vtt" ${srcLangAttr}="en" label="English" ${defaultAttr} />\n` +
        `${innerIndent}<track kind="captions" src="${videoName}-es.vtt" ${srcLangAttr}="es" label="Spanish" />`;
    addMultiTrackAction.edit.replace(document.uri, videoRange, buildNewText(multiTrack));
    actions.push(addMultiTrackAction);
    // Action 3 - Add a subtitles track (for translated content rather than same-language captions)
    const addSubtitlesAction = new vscode.CodeAction("Add <track> for subtitles", vscode.CodeActionKind.QuickFix);
    addSubtitlesAction.diagnostics = [diagnostic];
    addSubtitlesAction.edit = new vscode.WorkspaceEdit();
    const subtitleTrack = `${innerIndent}<track kind="subtitles" src="${videoName}-subtitles.vtt" ${srcLangAttr}="en" label="English" ${defaultAttr} />`;
    addSubtitlesAction.edit.replace(document.uri, videoRange, buildNewText(subtitleTrack));
    actions.push(addSubtitlesAction);
    return actions;
}
