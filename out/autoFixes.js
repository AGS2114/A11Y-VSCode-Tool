"use strict";
/**
 * Auto-Fix Provider - Accessibility Assistant
 *
 * Purpose:
 * Implements the VS Code CodeActionProvider interface to surface quick-fix
 * actions for every diagnostic rule the checker can raise. When a user hovers
 * over an underlined accessibility issue and clicks the lightbulb (or presses
 * Ctrl+.), this class is called to produce the list of available fixes.
 *
 * Each branch of `provideCodeActions` maps a diagnostic message to the
 * corresponding fixer function in `rules/fixers`. Fixers return one or more
 * `vscode.CodeAction` objects whose `edit` property contains the workspace
 * edit that will be applied when the action is accepted.
 *
 * The class is also instantiated directly by the `a11y.autoFix` and
 * `a11y.fixAllInFile` commands in extension.tsx so that programmatic fixes
 * can reuse exactly the same fixer logic as the in-editor lightbulb flow.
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
exports.autoFixer = void 0;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("./diagnosticsMessages");
const fixers = __importStar(require("./rules/fixers"));
/**
 * Provides quick-fix code actions for all supported accessibility diagnostics.
 *
 * Registered against TSX, JSX, HTML, and CSS files via
 * `vscode.languages.registerCodeActionsProvider` inside `enableA11y`.
 * The `providedCodeActionKinds` static member tells VS Code that this provider
 * only emits `QuickFix` actions, which keeps the lightbulb menu uncluttered.
 */
class autoFixer {
    /**
     * Inspects the diagnostics overlapping the given `range` and returns a
     * `CodeAction` for each one that has a known fixer.
     *
     * The method iterates `context.diagnostics` rather than looking up the
     * DiagnosticCollection directly, so it works correctly both when triggered
     * by the editor lightbulb and when called programmatically from the
     * `fixAllInFile` command.
     *
     * Diagnostics whose message does not match any known rule key are silently
     * ignored - no action is emitted for them.
     *
     * @param document   The document containing the flagged code.
     * @param range      The range at which the code action was requested.
     * @param context    Carries the subset of diagnostics that overlap `range`.
     * @returns          An array of quick-fix actions (may be empty).
     */
    provideCodeActions(document, range, context) {
        const actions = [];
        // Selection strategy:
        //   1. Among all context diagnostics, pick the one whose range contains the
        //      cursor (range.start) and has the smallest span (most specific element).
        //   2. If no diagnostic strictly contains the cursor (e.g. cursor is between
        //      two flagged elements), fall back to the one whose start line is closest.
        //   3. If context.diagnostics is somehow empty, bail out immediately.
        if (context.diagnostics.length === 0) {
            return actions;
        }
        const cursorLine = range.start.line;
        const cursorChar = range.start.character;
        // Step 1 - find diagnostics that actually contain the cursor position
        const containing = context.diagnostics.filter((d) => d.range.start.line <= cursorLine && d.range.end.line >= cursorLine);
        const pool = containing.length > 0 ? containing : context.diagnostics;
        // Step 2 - from the pool, pick the one with the smallest range (most specific)
        const best = pool.reduce((prev, curr) => {
            const prevSpan = (prev.range.end.line - prev.range.start.line) * 100000 +
                (prev.range.end.character - prev.range.start.character);
            const currSpan = (curr.range.end.line - curr.range.start.line) * 100000 +
                (curr.range.end.character - curr.range.start.character);
            return currSpan < prevSpan ? curr : prev;
        });
        for (const diagnostic of [best]) {
            const message = diagnostic.message;
            if (message === diagnosticsMessages_1.diagnosticsMessages.missingAlt.message) {
                actions.push(...fixers.createAltTextActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.unlabelledInput.message) {
                actions.push(...fixers.createInputLabelActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingRole.message) {
                actions.push(...fixers.createRoleActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingLinkText.message) {
                actions.push(...fixers.createLinkTextActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.emptyButton.message) {
                actions.push(...fixers.createButtonTextActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingAutocomplete.message) {
                actions.push(...fixers.createMissingAutocompleteActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.duplicateId.message) {
                actions.push(fixers.createUniqueIdAction(document, diagnostic));
            }
            else if (message.startsWith(diagnosticsMessages_1.diagnosticsMessages.nonSemanticContainer.message)) {
                actions.push(...fixers.createSemanticHtmlActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingMainLandmark.message) {
                actions.push(...fixers.createMissingMainLandmarkActions(document, diagnostic));
            }
            else if (message.startsWith(diagnosticsMessages_1.diagnosticsMessages.multipleMainLandmarks.message)) {
                actions.push(...fixers.createMultipleMainLandmarksActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingTableHeaders.message) {
                actions.push(...fixers.createTableHeaderActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingFormLabel.message) {
                actions.push(...fixers.createFormLabelActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingSkipLink.message) {
                actions.push(...fixers.createSkipLinkActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.poorHeadingHierarchy.message) {
                actions.push(...fixers.createHeadingHierarchyActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingLangAttribute.message) {
                actions.push(...fixers.createLangAttributeActions(document, diagnostic));
            }
            else if (message.startsWith(diagnosticsMessages_1.diagnosticsMessages.lowContrast.message)) {
                actions.push(...fixers.createContrastActions(document, diagnostic));
            }
            else if (message.startsWith(diagnosticsMessages_1.diagnosticsMessages.invalidAriaAttribute.message)) {
                actions.push(...fixers.createInvalidAriaActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.listItemOutsideList.message) {
                actions.push(...fixers.createListItemActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.submitButtonOutsideForm.message) {
                actions.push(...fixers.createSubmitButtonActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.anchorWithoutHref.message) {
                actions.push(...fixers.createAnchorToButtonActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.positiveTabindex.message) {
                actions.push(...fixers.createTabindexAction(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.videoWithoutCaptions.message) {
                actions.push(...fixers.createVideoCaptionsActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.redundantAriaRole.message) {
                actions.push(fixers.createRemoveRedundantRoleAction(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingAriaExpanded.message) {
                actions.push(...fixers.createAriaExpandedActions(document, diagnostic));
            }
            else if (message.startsWith(diagnosticsMessages_1.diagnosticsMessages.missingPageTitle.message)) {
                actions.push(...fixers.createPageTitleActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.emptyHeading.message) {
                actions.push(...fixers.createEmptyHeadingAction(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.headingUsedForStyling.message) {
                actions.push(...fixers.createHeadingUsedForStylingActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingNavLandmark.message) {
                actions.push(...fixers.createNavLandmarkActions(document, diagnostic));
            }
            else if (message === diagnosticsMessages_1.diagnosticsMessages.missingFocusIndicator.message) {
                actions.push(...fixers.createFocusIndicatorActions(document, diagnostic));
            }
        }
        return actions;
    }
}
exports.autoFixer = autoFixer;
autoFixer.providedCodeActionKinds = [vscode.CodeActionKind.QuickFix];
