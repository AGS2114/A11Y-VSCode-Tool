"use strict";
/**
 * Accessibility Fixer - Missing Autocomplete
 *
 * Purpose:
 * Provides code actions to fix form inputs that are missing an autocomplete attribute.
 * The autocomplete attribute enables browsers and password managers to pre-fill fields
 * on behalf of users, which is especially important for users with motor impairments
 * or cognitive disabilities who find repeated data entry difficult.
 *
 * Fix strategy:
 * 1. Collects the full input tag text (up to 10 lines) to read its type, name, and id
 * 2. Uses the input's type, name, and id to derive a specific recommended autocomplete
 *    token that best matches the field's likely purpose
 * 3. Offers additional password-specific actions when the input type is "password"
 * 4. Always includes a generic "on" action and an "off" action as fallback options
 * 5. Uses findMultiLineTagInsertPosition to insert the attribute at the correct position
 *    even when the opening tag spans multiple lines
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
exports.createMissingAutocompleteActions = createMissingAutocompleteActions;
const vscode = __importStar(require("vscode"));
const utils_1 = require("../utils");
function createMissingAutocompleteActions(document, diagnostic) {
    const actions = [];
    // Uses camelCase autoComplete in React/JSX files and lowercase autocomplete in HTML
    const isReactFile = document.fileName.endsWith(".tsx") || document.fileName.endsWith(".jsx");
    const attributeName = isReactFile ? "autoComplete" : "autocomplete";
    // Collects the full opening tag text across multiple lines so type, name, and id
    // attributes can be read even when the tag is spread across several lines
    const startLine = diagnostic.range.start.line;
    const lines = [];
    const maxLines = Math.min(document.lineCount, startLine + 10);
    for (let i = startLine; i < maxLines; i++) {
        lines.push(document.lineAt(i).text);
        if (/\/?>/.test(document.lineAt(i).text))
            break;
    }
    const fullTagText = lines.join(" ");
    const typeMatch = fullTagText.match(/type\s*=\s*["']([^"']+)["']/);
    const nameMatch = fullTagText.match(/name\s*=\s*["']([^"']+)["']/);
    const idMatch = fullTagText.match(/id\s*=\s*["']([^"']+)["']/);
    const inputType = typeMatch?.[1]?.toLowerCase() || "text";
    const inputName = nameMatch?.[1]?.toLowerCase() || "";
    const inputId = idMatch?.[1]?.toLowerCase() || "";
    // Finds the correct position within a potentially multi-line opening tag
    // where the autocomplete attribute should be inserted
    const insertTarget = (0, utils_1.findMultiLineTagInsertPosition)(document, startLine);
    const makeAction = (label, value, isPreferred = false) => {
        const action = new vscode.CodeAction(label, vscode.CodeActionKind.QuickFix);
        action.diagnostics = [diagnostic];
        action.isPreferred = isPreferred;
        action.edit = new vscode.WorkspaceEdit();
        action.edit.insert(document.uri, insertTarget, ` ${attributeName}="${value}"`);
        return action;
    };
    // Action 1 - Specific recommended value derived from the input's type, name, and id
    // Marked as preferred since it represents the most semantically accurate choice
    const autocompleteValue = (0, utils_1.suggestAutocompleteValue)(inputType, inputName, inputId);
    if (autocompleteValue) {
        actions.push(makeAction(`Add ${attributeName}="${autocompleteValue}" (recommended)`, autocompleteValue, true));
    }
    // Actions 2 & 3 - Password-specific variants offered when the recommended value
    // does not already cover the new-password or current-password token
    if (inputType === "password" && autocompleteValue !== "new-password") {
        actions.push(makeAction(`Add ${attributeName}="new-password"`, "new-password"));
    }
    if (inputType === "password" && autocompleteValue !== "current-password") {
        actions.push(makeAction(`Add ${attributeName}="current-password"`, "current-password"));
    }
    // Action 4 - Generic "on" tells the browser to autofill using its own heuristics
    if (autocompleteValue !== "on") {
        actions.push(makeAction(`Add ${attributeName}="on" (generic)`, "on"));
    }
    // Action 5 - Explicit "off" opts out of autofill entirely (e.g. OTP fields, custom inputs)
    actions.push(makeAction(`Add ${attributeName}="off" (disable autofill)`, "off"));
    return actions;
}
