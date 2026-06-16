"use strict";
/**
 * Accessibility Fixer - Missing Link Text
 *
 * Purpose:
 * Provides code actions to fix <a> elements that have no accessible name. Links without
 * descriptive text are announced only as "link" by screen readers, giving users no
 * information about the link's destination or purpose. This is especially problematic
 * for icon-only links that contain only an SVG or image with no visible label.
 *
 * Fix strategy:
 * 1. Collects the full anchor element text across single or multi-line diagnostic ranges
 * 2. Infers a meaningful link label from the href value (path segments, mailto, tel,
 *    fragment identifiers) falling back to a generic "Link" placeholder
 * 3. Detects icon-only links (containing SVG or img) to adjust action labels accordingly
 * 4. Offers two fix options:
 *    - Add aria-label (works for all links, including icon-only links)
 *    - Add visible inner text (offered for text links only, not icon-only links)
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
exports.createLinkTextActions = createLinkTextActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createLinkTextActions(document, diagnostic) {
    const actions = [];
    const startLine = diagnostic.range.start.line;
    const endLine = diagnostic.range.end.line;
    // Collects the full anchor text, handling both single-line and multi-line elements
    let fullLinkText = "";
    for (let i = startLine; i <= endLine; i++) {
        const lineText = document.lineAt(i).text;
        if (i === startLine && i === endLine) {
            fullLinkText = lineText.substring(diagnostic.range.start.character, diagnostic.range.end.character);
        }
        else if (i === startLine) {
            fullLinkText +=
                lineText.substring(diagnostic.range.start.character) + "\n";
        }
        else if (i === endLine) {
            fullLinkText += lineText.substring(0, diagnostic.range.end.character);
        }
        else {
            fullLinkText += lineText + "\n";
        }
    }
    const linkRange = new vscode.Range(startLine, diagnostic.range.start.character, endLine, diagnostic.range.end.character);
    const hrefMatch = fullLinkText.match(/href\s*=\s*["']([^"']+)["']/i);
    // Icon-only links (containing SVG or img) cannot receive visible inner text,
    // so the aria-label action label is adjusted to reflect this
    const isIconOnly = /<svg\b/i.test(fullLinkText) || /<img\b/i.test(fullLinkText);
    let linkText = "Link";
    // Derives a meaningful label from the href value using common URL patterns
    if (hrefMatch) {
        const href = hrefMatch[1];
        if (href.includes("mailto:"))
            linkText = "Email us";
        else if (href.includes("tel:"))
            linkText = "Call us";
        else if (href.startsWith("#")) {
            // Uses the fragment identifier (e.g. #about-us → "About Us") as the label
            const fragment = href.slice(1);
            if (fragment.length > 0) {
                linkText = fragment
                    .replace(/[-_]/g, " ")
                    .split(" ")
                    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                    .join(" ");
            }
        }
        else {
            // Matches known path segments to common labels, falling back to the last
            // URL segment with hyphens and underscores replaced by spaces
            if (href.includes("/about"))
                linkText = "About";
            else if (href.includes("/contact"))
                linkText = "Contact";
            else if (href.includes("/home"))
                linkText = "Home";
            else if (href.includes("/blog"))
                linkText = "Blog";
            else if (href.includes("/products"))
                linkText = "Products";
            else {
                const lastSegment = href.split("/").pop()?.split("?")[0] ?? "";
                const withoutExt = lastSegment.replace(/\.[a-z0-9]+$/i, "");
                if (withoutExt.length > 2) {
                    linkText = withoutExt
                        .replace(/[-_]/g, " ")
                        .split(" ")
                        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                        .join(" ");
                }
            }
        }
    }
    const insertPos = (0, utils_1.findAttributeInsertPosition)(fullLinkText);
    // Action 1 - Add aria-label (works for all link types, including icon-only links)
    const ariaLabelAction = new vscode.CodeAction(`Add aria-label="${linkText}"${isIconOnly ? " (icon-only link)" : ""}`, vscode.CodeActionKind.QuickFix);
    ariaLabelAction.diagnostics = [diagnostic];
    ariaLabelAction.isPreferred = true;
    ariaLabelAction.edit = new vscode.WorkspaceEdit();
    const newLinkAriaLabel = fullLinkText.slice(0, insertPos) +
        ` aria-label="${linkText}"` +
        fullLinkText.slice(insertPos);
    ariaLabelAction.edit.replace(document.uri, linkRange, newLinkAriaLabel);
    actions.push(ariaLabelAction);
    // Action 2 - Add visible inner text (not offered for icon-only links since inner
    // content already exists and adding text would disrupt the icon layout)
    if (!isIconOnly) {
        const addTextAction = new vscode.CodeAction(`Add text: "${linkText}"`, vscode.CodeActionKind.QuickFix);
        addTextAction.diagnostics = [diagnostic];
        addTextAction.edit = new vscode.WorkspaceEdit();
        // Inserts text immediately after the closing > of the opening tag
        const openTagEnd = fullLinkText.indexOf(">", insertPos);
        if (openTagEnd !== -1) {
            const afterOpenTag = openTagEnd + 1;
            const newLinkWithText = fullLinkText.slice(0, afterOpenTag) +
                linkText +
                fullLinkText.slice(afterOpenTag);
            addTextAction.edit.replace(document.uri, linkRange, newLinkWithText);
            actions.push(addTextAction);
        }
    }
    return actions;
}
