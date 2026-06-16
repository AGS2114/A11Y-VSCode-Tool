"use strict";
/**
 * Accessibility Fixer - Missing Lang Attribute
 *
 * Purpose:
 * Provides code actions to fix <html> elements that are missing a lang attribute.
 * The lang attribute tells screen readers which language to use when reading the page,
 * ensuring correct pronunciation and enabling language-specific features in assistive
 * technologies. Its absence is a WCAG 2 Level A failure.
 *
 * Fix strategy:
 * 1. Locates the <html> tag on the flagged line
 * 2. Offers one action per supported language, inserting the lang attribute immediately
 *    after the opening <html tag name to preserve any existing attributes
 * 3. Marks English as the preferred (first) action since it is the most common default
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
exports.createLangAttributeActions = createLangAttributeActions;
const vscode = __importStar(require("vscode"));
function createLangAttributeActions(document, diagnostic) {
    const actions = [];
    const line = document.lineAt(diagnostic.range.start.line);
    const lineText = line.text;
    const languages = [
        { code: "en", name: "English" },
        { code: "es", name: "Spanish" },
        { code: "fr", name: "French" },
        { code: "de", name: "German" },
        { code: "it", name: "Italian" },
        { code: "pt", name: "Portuguese" },
        { code: "zh", name: "Chinese" },
        { code: "ja", name: "Japanese" },
        { code: "ko", name: "Korean" },
        { code: "ar", name: "Arabic" },
    ];
    // Generates one action per language, each inserting lang="xx" directly after
    // the <html tag name so the attribute appears first in the element
    languages.forEach((lang, index) => {
        const addLangAction = new vscode.CodeAction(`Add lang="${lang.code}" (${lang.name})`, vscode.CodeActionKind.QuickFix);
        addLangAction.diagnostics = [diagnostic];
        if (index === 0)
            addLangAction.isPreferred = true;
        addLangAction.edit = new vscode.WorkspaceEdit();
        // Finds the exact position after the <html tag name to insert the lang attribute
        const htmlMatch = lineText.match(/<[Hh][Tt][Mm][Ll]\b/);
        if (htmlMatch) {
            const insertPos = htmlMatch.index + htmlMatch[0].length;
            const newLineText = lineText.slice(0, insertPos) +
                ` lang="${lang.code}"` +
                lineText.slice(insertPos);
            addLangAction.edit.replace(document.uri, line.range, newLineText);
            actions.push(addLangAction);
        }
    });
    return actions;
}
