"use strict";
/**
 * Accessibility Checker - Accessibility Assistant
 *
 * Purpose:
 * The main entry point for running accessibility checks against a single file's
 * source text. Orchestrates all individual rule checkers - both document-level
 * checks (run once per file) and line-by-line checks (processed in chunks for
 * performance) - and returns the combined set of VS Code diagnostics.
 *
 * This module is the only place that decides which checkers run and in what
 * order. The extension host (extension.tsx) calls runA11yCheck per file and
 * stores the returned diagnostics in the DiagnosticCollection.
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
exports.runA11yCheck = runA11yCheck;
exports.getA11yStatistics = getA11yStatistics;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("./diagnosticsMessages");
const checkers = __importStar(require("./rules/checkers"));
/**
 * Runs all enabled accessibility rules against the provided source text and
 * returns the resulting diagnostics.
 *
 * Document-level checks (heading hierarchy, duplicate IDs, lang attribute, etc.)
 * are executed once against the full stripped text. Line-by-line checks are
 * batched into chunks of 100 lines to avoid blocking the event loop on large
 * files.
 *
 * Both HTML-comment and JS-style comments are stripped before any rule runs so
 * that checkers do not raise false positives against commented-out code.
 *
 * @param text    The raw source text of the file to analyse.
 * @param uri     The VS Code URI of the file, used to determine the file type
 *                (e.g. `.css` files skip HTML-only rules).
 * @param options Runtime configuration forwarded from the extension host,
 *                including the list of enabled rules, severity overrides, and
 *                the per-file diagnostic cap.
 * @returns       A flat array of VS Code Diagnostic objects ready to be stored
 *                in the DiagnosticCollection.
 */
function runA11yCheck(text, uri, options = {}) {
    const startTime = Date.now();
    const diagnostics = [];
    const lines = text.split("\n");
    const isCSSFile = uri.fsPath.endsWith(".css");
    const strippedLines = stripBlockComments(lines.map((line) => stripLineComments(line)));
    const strippedText = strippedLines.join("\n");
    const enabledRules = options.enabledRules || [
        "missingAlt",
        "unlabelledInput",
        "missingRole",
        "lowContrast",
        "missingLinkText",
        "emptyButton",
        "missingTableHeaders",
        "invalidAriaAttribute",
        "duplicateId",
        "missingFormLabel",
        "missingAutocomplete",
        "poorHeadingHierarchy",
        "missingLangAttribute",
        "missingSkipLink",
        "nonSemanticContainer",
        "missingMainLandmark",
        "multipleMainLandmarks",
        "listItemOutsideList",
        "missingNavLandmark",
        "submitButtonOutsideForm",
        "anchorWithoutHref",
        "positiveTabindex",
        "missingFocusIndicator",
        "videoWithoutCaptions",
        "redundantAriaRole",
        "missingAriaExpanded",
        "missingPageTitle",
        "emptyHeading",
        "headingUsedForStyling",
    ];
    // === Document-level checks (run once, not per line) === //
    if (enabledRules.includes("duplicateId") && !isCSSFile) {
        diagnostics.push(...checkers.checkDuplicateIds(strippedText, options));
    }
    if (enabledRules.includes("poorHeadingHierarchy") && !isCSSFile) {
        diagnostics.push(...checkers.checkHeadingHierarchy(strippedText, options));
    }
    if (enabledRules.includes("missingLangAttribute") && !isCSSFile) {
        diagnostics.push(...checkers.checkMissingLangAttribute(strippedText, options));
    }
    if (enabledRules.includes("missingPageTitle") && !isCSSFile) {
        diagnostics.push(...checkers.checkMissingPageTitle(strippedText, options));
    }
    if (enabledRules.includes("missingSkipLink") && !isCSSFile) {
        diagnostics.push(...checkers.checkMissingSkipLink(strippedText, options));
    }
    if (enabledRules.includes("missingMainLandmark") && !isCSSFile) {
        diagnostics.push(...checkers.checkMissingMainLandmark(strippedLines, 0, options));
    }
    if (enabledRules.includes("multipleMainLandmarks") && !isCSSFile) {
        diagnostics.push(...checkers.checkMultipleMainLandmarks(strippedLines, 0, options));
    }
    // === Line-by-line checks (process in chunks) === //
    const chunkSize = 100;
    for (let i = 0; i < strippedLines.length; i += chunkSize) {
        const chunk = strippedLines.slice(i, Math.min(i + chunkSize, strippedLines.length));
        chunk.forEach((line, chunkIndex) => {
            const lineIndex = i + chunkIndex;
            // Skip lines that are entirely comments
            if (line.trim() === "")
                return;
            if (enabledRules.includes("missingAlt") && !isCSSFile) {
                diagnostics.push(...checkers.checkMissingAlt(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("unlabelledInput") && !isCSSFile) {
                diagnostics.push(...checkers.checkUnlabelledInput(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("missingAutocomplete")) {
                diagnostics.push(...checkers.checkMissingAutocomplete(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("missingRole") && !isCSSFile) {
                diagnostics.push(...checkers.checkMissingRole(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("lowContrast")) {
                if (isCSSFile) {
                    diagnostics.push(...checkers.checkLowContrastCSS(strippedLines, lineIndex, options));
                }
                else {
                    diagnostics.push(...checkers.checkLowContrast(line, lineIndex, options, strippedLines));
                }
            }
            if (enabledRules.includes("invalidAriaAttribute") && !isCSSFile) {
                diagnostics.push(...checkers.checkInvalidAriaAttribute(line, lineIndex, options));
            }
            if (enabledRules.includes("missingLinkText") && !isCSSFile) {
                diagnostics.push(...checkers.checkMissingLinkText(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("emptyButton") && !isCSSFile) {
                diagnostics.push(...checkers.checkEmptyButton(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("missingTableHeaders") && !isCSSFile) {
                diagnostics.push(...checkers.checkMissingTableHeaders(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("missingFormLabel") && !isCSSFile) {
                diagnostics.push(...checkers.checkMissingFormLabel(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("nonSemanticContainer") && !isCSSFile) {
                diagnostics.push(...checkers.checkNonSemanticContainer(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("listItemOutsideList") && !isCSSFile) {
                diagnostics.push(...checkers.checkListItemOutsideList(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("missingNavLandmark") && !isCSSFile) {
                diagnostics.push(...checkers.checkMissingNavLandmark(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("submitButtonOutsideForm") && !isCSSFile) {
                diagnostics.push(...checkers.checkSubmitButtonOutsideForm(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("anchorWithoutHref") && !isCSSFile) {
                diagnostics.push(...checkers.checkAnchorWithoutHref(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("positiveTabindex") && !isCSSFile) {
                diagnostics.push(...checkers.checkPositiveTabindex(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("missingFocusIndicator")) {
                diagnostics.push(...checkers.checkMissingFocusIndicator(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("videoWithoutCaptions") && !isCSSFile) {
                diagnostics.push(...checkers.checkVideoWithoutCaptions(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("redundantAriaRole") && !isCSSFile) {
                diagnostics.push(...checkers.checkRedundantAriaRole(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("missingAriaExpanded") && !isCSSFile) {
                diagnostics.push(...checkers.checkMissingAriaExpanded(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("emptyHeading") && !isCSSFile) {
                diagnostics.push(...checkers.checkEmptyHeading(strippedLines, lineIndex, options));
            }
            if (enabledRules.includes("headingUsedForStyling") && !isCSSFile) {
                diagnostics.push(...checkers.checkHeadingUsedForStyling(strippedLines, lineIndex, options));
            }
        });
    }
    // === Performance tracking === //
    if (options.checkPerformance) {
        const elapsed = Date.now() - startTime;
        console.log(`A11y check completed in ${elapsed}ms`);
        console.log(`Found ${diagnostics.length} issues`);
    }
    return diagnostics;
}
// ============================================================================
// Helper Functions
// ============================================================================
/**
 * Aggregates a flat array of diagnostics into summary statistics used by the
 * dashboard webview and the report generator.
 *
 * `byType` is keyed by the rule message key (e.g. `"missingAlt"`) and counts
 * how many diagnostics were raised by that rule. `bySeverity` is keyed by the
 * VS Code DiagnosticSeverity enum name (e.g. `"Error"`, `"Warning"`).
 *
 * @param diagnostics The diagnostics to summarise, typically the full contents
 *                    of the DiagnosticCollection across all open files.
 * @returns An object containing the total count and two breakdown maps.
 */
function getA11yStatistics(diagnostics) {
    const stats = {
        total: diagnostics.length,
        byType: {},
        bySeverity: {},
    };
    diagnostics.forEach((diag) => {
        const ruleKey = Object.keys(diagnosticsMessages_1.diagnosticsMessages).find((k) => diag.message.startsWith(diagnosticsMessages_1.diagnosticsMessages[k].message)) ||
            diag.message;
        const severity = vscode.DiagnosticSeverity[diag.severity];
        stats.byType[ruleKey] = (stats.byType[ruleKey] || 0) + 1;
        stats.bySeverity[severity] = (stats.bySeverity[severity] || 0) + 1;
    });
    return stats;
}
/**
 * Strips single-line comments from a source line before it is passed to any
 * rule checker.
 *
 * Handles four comment forms:
 * - `// …` JS/TS line comments (whole-line and trailing)
 * - `/* … *​/` inline block comments
 * - `<!-- … -->` HTML inline comments
 * - `{/* … *​/}` JSX expression comments
 *
 * Lines that consist entirely of a comment are returned as an empty string so
 * that the line-index mapping is preserved.
 */
function stripLineComments(line) {
    if (/^\s*\/\//.test(line))
        return "";
    if (/^\s*\/\*.*\*\/\s*$/.test(line))
        return "";
    if (/^\s*<!--.*-->\s*$/.test(line))
        return "";
    if (/^\s*\{\/\*.*\*\/\}\s*$/.test(line))
        return "";
    let result = line.replace(/(?<!:)\/\/.*$/, "");
    result = result.replace(/\/\*.*?\*\//g, "");
    result = result.replace(/<!--.*?-->/g, "");
    result = result.replace(/\{\/\*.*?\*\/\}/g, "");
    return result;
}
/**
 * Removes multi-line block comments that span more than one source line.
 *
 * Processes the array produced by `stripLineComments` and tracks an
 * `inBlockComment` flag across lines. Lines fully inside a block comment are
 * replaced with empty strings to preserve line indices; partial lines have
 * the comment portion removed.
 *
 * Supports both `/* … *​/` (JS/CSS) and `<!-- … -->` (HTML) block forms.
 *
 * @param lines Lines that have already been processed by `stripLineComments`.
 * @returns     A new array of the same length with block-comment text removed.
 */
function stripBlockComments(lines) {
    const result = [];
    let inBlockComment = false;
    for (const line of lines) {
        let processedLine = line;
        if (inBlockComment) {
            const endIdx = processedLine.search(/\*\/|-->/);
            if (endIdx !== -1) {
                processedLine = processedLine.replace(/^.*?(\*\/|-->)/, "");
                inBlockComment = false;
            }
            else {
                result.push("");
                continue;
            }
        }
        const openIdx = processedLine.search(/\/\*|<!--/);
        if (openIdx !== -1) {
            const closeIdx = processedLine.search(/\*\/|-->/);
            if (closeIdx === -1 || closeIdx <= openIdx) {
                processedLine = processedLine.slice(0, openIdx);
                inBlockComment = true;
            }
        }
        result.push(processedLine);
    }
    return result;
}
