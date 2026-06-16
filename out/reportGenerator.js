"use strict";
/**
 * Report Generator - Accessibility Assistant
 *
 * Purpose:
 * Produces a structured Markdown accessibility report from the current set of
 * VS Code diagnostics. The report is opened as a new untitled document in the
 * editor when the user runs `a11y.exportReport`, giving them a portable
 * summary they can save, share, or commit alongside their codebase.
 *
 * The report includes:
 * - An overall accessibility score (0–100) with a visual progress bar.
 * - Issue counts broken down by severity.
 * - Issues grouped by the four WCAG principles (Perceivable, Operable,
 *   Understandable, Robust).
 * - A detailed rule reference with WCAG criterion, impact, description,
 *   how-to-fix guidance, and auto-fixability status.
 * - A per-file summary table and per-file issue lists (when a `FileDiagnosticMap`
 *   is supplied).
 * - A WCAG compliance summary listing every failing criterion.
 * - A prioritised action plan ordered by impact (Critical → Minor).
 * - Manual testing recommendations and a curated resources list.
 *
 * All rule metadata (labels, WCAG references, descriptions, fixes) is defined
 * statically in `RULE_META` so the report is self-contained and does not depend
 * on any external data source.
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
exports.generateTextReport = generateTextReport;
const vscode = __importStar(require("vscode"));
const allyChecker_1 = require("./allyChecker");
const RULE_META = {
    missingAlt: {
        label: "Missing Alt Text",
        wcag: "1.1.1 Non-text Content",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/non-text-content",
        principle: "Perceivable",
        level: "A",
        impact: "Critical",
        description: "Images without alternative text are invisible to screen-reader users.",
        howToFix: 'Add a descriptive `alt` attribute to every `<img>`. Use `alt=""` for purely decorative images.',
        autoFixable: true,
    },
    unlabelledInput: {
        label: "Unlabelled Input",
        wcag: "1.3.1 Info and Relationships / 4.1.2 Name, Role, Value",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships",
        principle: "Perceivable / Robust",
        level: "A",
        impact: "Critical",
        description: "Form inputs without an associated label cannot be identified by assistive technology.",
        howToFix: 'Use a `<label for="...">` element, or add `aria-label` / `aria-labelledby` to the input.',
        autoFixable: true,
    },
    missingRole: {
        label: "Missing ARIA Role",
        wcag: "4.1.2 Name, Role, Value",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value",
        principle: "Robust",
        level: "A",
        impact: "Serious",
        description: "Interactive or landmark elements without a role may be unrecognisable to assistive technology.",
        howToFix: "Add an appropriate `role` attribute or replace with a semantic HTML element.",
        autoFixable: true,
    },
    lowContrast: {
        label: "Low Colour Contrast",
        wcag: "1.4.3 Contrast (Minimum)",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum",
        principle: "Perceivable",
        level: "AA",
        impact: "Serious",
        description: "Text that does not meet the required contrast ratio (4.5:1 for normal text, 3:1 for large text) is hard to read for users with low vision.",
        howToFix: "Adjust foreground or background colour values to achieve the required contrast ratio. Use a contrast checker such as https://webaim.org/resources/contrastchecker/",
        autoFixable: true,
    },
    missingLinkText: {
        label: "Missing Link Text",
        wcag: "2.4.4 Link Purpose (In Context)",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/link-purpose-in-context",
        principle: "Operable",
        level: "A",
        impact: "Serious",
        description: "Links without descriptive text provide no meaningful information to screen-reader users navigating by links.",
        howToFix: "Add visible text content inside the `<a>` element, or supply `aria-label` / `aria-labelledby`.",
        autoFixable: true,
    },
    emptyButton: {
        label: "Empty Button",
        wcag: "4.1.2 Name, Role, Value",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value",
        principle: "Robust",
        level: "A",
        impact: "Critical",
        description: "Buttons with no accessible name cannot be identified by assistive technology users.",
        howToFix: "Add visible text content inside the `<button>`, or use `aria-label` / `aria-labelledby` / `title`.",
        autoFixable: true,
    },
    missingTableHeaders: {
        label: "Missing Table Headers",
        wcag: "1.3.1 Info and Relationships",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships",
        principle: "Perceivable",
        level: "A",
        impact: "Serious",
        description: "Data tables without `<th>` header cells make it impossible for screen-reader users to understand the relationship between data and its column/row header.",
        howToFix: 'Add `<th scope="col">` header cells to every data column (and `<th scope="row">` for row headers).',
        autoFixable: true,
    },
    invalidAriaAttribute: {
        label: "Invalid ARIA Attribute",
        wcag: "4.1.2 Name, Role, Value",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value",
        principle: "Robust",
        level: "A",
        impact: "Moderate",
        description: "ARIA attributes that do not exist, are misspelled, or have an invalid value break the accessibility contract for assistive technologies.",
        howToFix: "Correct the attribute name and value against the ARIA specification: https://www.w3.org/TR/wai-aria/",
        autoFixable: true,
    },
    duplicateId: {
        label: "Duplicate ID",
        wcag: "4.1.1 Parsing",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/parsing",
        principle: "Robust",
        level: "A",
        impact: "Serious",
        description: "Duplicate `id` values cause unpredictable behaviour when assistive technologies try to resolve label associations.",
        howToFix: "Ensure every `id` value is unique within the document.",
        autoFixable: true,
    },
    missingFormLabel: {
        label: "Missing Form Label",
        wcag: "1.3.1 Info and Relationships / 3.3.2 Labels or Instructions",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/labels-or-instructions",
        principle: "Perceivable / Understandable",
        level: "A",
        impact: "Critical",
        description: "Form controls that lack a visible or programmatic label leave users unable to understand what input is required.",
        howToFix: 'Wrap the control in a `<label>`, or link a separate `<label for="...">` to the control\'s `id`.',
        autoFixable: true,
    },
    missingAutocomplete: {
        label: "Missing Autocomplete",
        wcag: "1.3.5 Identify Input Purpose",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/identify-input-purpose",
        principle: "Perceivable",
        level: "AA",
        impact: "Moderate",
        description: "Personal-data input fields without an `autocomplete` attribute prevent browsers and assistive technologies from helping users complete forms.",
        howToFix: 'Add an appropriate `autocomplete` attribute (e.g. `autocomplete="name"`, `autocomplete="email"`).',
        autoFixable: true,
    },
    poorHeadingHierarchy: {
        label: "Poor Heading Hierarchy",
        wcag: "1.3.1 Info and Relationships / 2.4.6 Headings and Labels",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/headings-and-labels",
        principle: "Perceivable / Operable",
        level: "AA",
        impact: "Moderate",
        description: "Skipping heading levels (e.g. jumping from `<h1>` to `<h3>`) breaks the document outline and confuses screen-reader navigation.",
        howToFix: "Use headings in strictly nested order: `<h1>` → `<h2>` → `<h3>`, without skipping levels.",
        autoFixable: true,
    },
    missingLangAttribute: {
        label: "Missing Language Attribute",
        wcag: "3.1.1 Language of Page",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/language-of-page",
        principle: "Understandable",
        level: "A",
        impact: "Serious",
        description: "Without a `lang` attribute on `<html>`, screen readers cannot select the correct language profile and will mispronounce content.",
        howToFix: 'Add `lang="en"` (or the appropriate BCP 47 language tag) to the `<html>` element.',
        autoFixable: true,
    },
    missingSkipLink: {
        label: "Missing Skip Navigation Link",
        wcag: "2.4.1 Bypass Blocks",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/bypass-blocks",
        principle: "Operable",
        level: "A",
        impact: "Moderate",
        description: "Without a skip link, keyboard-only users must tab through all navigation items on every page before reaching the main content.",
        howToFix: 'Add a visually-hidden anchor as the first focusable element: `<a class="skip-link" href="#main-content">Skip to main content</a>`.',
        autoFixable: true,
    },
    nonSemanticContainer: {
        label: "Non-Semantic Container Element",
        wcag: "1.3.1 Info and Relationships",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships",
        principle: "Perceivable",
        level: "A",
        impact: "Moderate",
        description: "Using generic `<div>` or `<span>` elements where semantic HTML5 landmark elements are more appropriate reduces the document's structural meaning.",
        howToFix: "Replace generic containers with semantic elements such as `<header>`, `<nav>`, `<main>`, `<article>`, `<section>`, `<aside>`, or `<footer>`.",
        autoFixable: true,
    },
    missingMainLandmark: {
        label: "Missing Main Landmark",
        wcag: "1.3.6 Identify Purpose / 2.4.1 Bypass Blocks",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/bypass-blocks",
        principle: "Perceivable / Operable",
        level: "A",
        impact: "Moderate",
        description: 'Pages without a `<main>` element or `role="main"` lack a primary landmark, making keyboard navigation harder for assistive-technology users.',
        howToFix: 'Wrap the primary page content in a single `<main>` element (or add `role="main"` to a suitable container).',
        autoFixable: true,
    },
    multipleMainLandmarks: {
        label: "Multiple Main Landmarks",
        wcag: "1.3.6 Identify Purpose",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/identify-purpose",
        principle: "Perceivable",
        level: "A",
        impact: "Moderate",
        description: "A page should contain exactly one `<main>` landmark. Multiple instances confuse landmark navigation.",
        howToFix: 'Ensure there is exactly one `<main>` (or `role="main"`) in the document. Hide non-primary instances with `aria-hidden="true"` if needed.',
        autoFixable: true,
    },
    listItemOutsideList: {
        label: "List Item Outside List",
        wcag: "1.3.1 Info and Relationships",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships",
        principle: "Perceivable",
        level: "A",
        impact: "Moderate",
        description: "`<li>` elements that are not children of `<ul>`, `<ol>`, or `<menu>` produce invalid HTML and confuse assistive technologies.",
        howToFix: "Wrap all `<li>` elements in an appropriate parent `<ul>` or `<ol>`.",
        autoFixable: true,
    },
    missingNavLandmark: {
        label: "Missing Nav Landmark Label",
        wcag: "2.4.1 Bypass Blocks / 2.4.6 Headings and Labels",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/bypass-blocks",
        principle: "Operable",
        level: "A",
        impact: "Moderate",
        description: "When a page contains multiple `<nav>` elements, each must have a unique accessible name so users can distinguish between them.",
        howToFix: 'Add `aria-label` or `aria-labelledby` to each `<nav>` element (e.g. `aria-label="Primary navigation"`).',
        autoFixable: true,
    },
    submitButtonOutsideForm: {
        label: "Submit Button Outside Form",
        wcag: "1.3.1 Info and Relationships",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships",
        principle: "Perceivable",
        level: "A",
        impact: "Moderate",
        description: 'A `<button type="submit">` that is not a descendant of a `<form>` element has no meaningful submit target.',
        howToFix: 'Move the submit button inside the relevant `<form>`, or change its type to `"button"` and handle submission via JavaScript.',
        autoFixable: true,
    },
    anchorWithoutHref: {
        label: "Anchor Without href",
        wcag: "4.1.2 Name, Role, Value",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value",
        principle: "Robust",
        level: "A",
        impact: "Serious",
        description: "An `<a>` element without an `href` is not keyboard-focusable and is announced as generic text rather than a link by screen readers.",
        howToFix: "Add a valid `href`, or replace the element with a `<button>` if it triggers a JavaScript action rather than navigating.",
        autoFixable: true,
    },
    positiveTabindex: {
        label: "Positive tabindex",
        wcag: "2.4.3 Focus Order",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/focus-order",
        principle: "Operable",
        level: "A",
        impact: "Moderate",
        description: "A `tabindex` value greater than 0 creates a custom tab order that is almost always incorrect and confusing for keyboard users.",
        howToFix: "Remove the `tabindex` attribute or set it to `0` (to make the element focusable in DOM order) or `-1` (to make it programmatically focusable only).",
        autoFixable: true,
    },
    missingFocusIndicator: {
        label: "Missing Focus Indicator",
        wcag: "2.4.7 Focus Visible",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/focus-visible",
        principle: "Operable",
        level: "AA",
        impact: "Serious",
        description: "CSS rules that set `outline: none` or `outline: 0` on `:focus` remove the keyboard focus indicator, making navigation impossible for some users.",
        howToFix: "Remove `outline: none` on `:focus`, or replace it with a clearly visible custom focus style (e.g. a coloured outline or box-shadow).",
        autoFixable: true,
    },
    videoWithoutCaptions: {
        label: "Video Without Captions",
        wcag: "1.2.2 Captions (Prerecorded)",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/captions-prerecorded",
        principle: "Perceivable",
        level: "A",
        impact: "Critical",
        description: 'Videos without a `<track kind="captions">` element are inaccessible to deaf or hard-of-hearing users.',
        howToFix: 'Add a `<track kind="captions" src="captions.vtt" srclang="en" label="English" default>` element inside the `<video>`.',
        autoFixable: true,
    },
    redundantAriaRole: {
        label: "Redundant ARIA Role",
        wcag: "4.1.2 Name, Role, Value",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value",
        principle: "Robust",
        level: "A",
        impact: "Minor",
        description: "Applying a `role` attribute whose value matches the implicit ARIA role of the element is redundant and adds noise to the accessibility tree.",
        howToFix: 'Remove the redundant `role` attribute (e.g. `role="button"` on a `<button>` element).',
        autoFixable: true,
    },
    missingAriaExpanded: {
        label: "Missing aria-expanded",
        wcag: "4.1.2 Name, Role, Value",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/name-role-value",
        principle: "Robust",
        level: "A",
        impact: "Serious",
        description: "Toggle controls (accordions, dropdowns, disclosure widgets) must communicate their expanded/collapsed state via `aria-expanded`.",
        howToFix: 'Add `aria-expanded="false"` initially, and toggle it to `"true"` in JavaScript when the controlled content is revealed.',
        autoFixable: true,
    },
    missingPageTitle: {
        label: "Missing Page Title",
        wcag: "2.4.2 Page Titled",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/page-titled",
        principle: "Operable",
        level: "A",
        impact: "Serious",
        description: "Pages without a `<title>` element cannot be identified in browser tabs or by screen readers when navigating between pages.",
        howToFix: "Add a descriptive `<title>` element inside `<head>` that uniquely identifies the page.",
        autoFixable: true,
    },
    emptyHeading: {
        label: "Empty Heading",
        wcag: "2.4.6 Headings and Labels",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/headings-and-labels",
        principle: "Operable",
        level: "AA",
        impact: "Moderate",
        description: "Heading elements (`<h1>`–`<h6>`) that contain no text provide empty entries in the document outline and confuse screen-reader navigation.",
        howToFix: "Add descriptive text content to the heading, or remove it if no heading is needed at that point.",
        autoFixable: true,
    },
    headingUsedForStyling: {
        label: "Heading Used for Styling Only",
        wcag: "1.3.1 Info and Relationships",
        wcagUrl: "https://www.w3.org/WAI/WCAG21/Understanding/info-and-relationships",
        principle: "Perceivable",
        level: "A",
        impact: "Moderate",
        description: "Using heading elements purely for visual font sizing rather than document structure pollutes the page outline.",
        howToFix: "Use CSS classes for visual size changes. Only use `<h1>`–`<h6>` where the text genuinely represents a section heading.",
        autoFixable: true,
    },
};
/**
 * Maps each WCAG principle to the rule keys that fall under it.
 * Used by `generateTextReport` to group issues in the "Issues by WCAG
 * Principle" section of the report. A rule may appear under more than one
 * principle when its WCAG criterion straddles two areas (e.g. `missingAutocomplete`
 * appears under both Perceivable and Understandable).
 */
const PRINCIPLES = {
    Perceivable: [
        "missingAlt",
        "lowContrast",
        "missingTableHeaders",
        "missingFormLabel",
        "missingAutocomplete",
        "missingLangAttribute",
        "nonSemanticContainer",
        "missingMainLandmark",
        "multipleMainLandmarks",
        "listItemOutsideList",
        "videoWithoutCaptions",
        "emptyHeading",
        "headingUsedForStyling",
    ],
    Operable: [
        "missingLinkText",
        "missingSkipLink",
        "poorHeadingHierarchy",
        "missingNavLandmark",
        "submitButtonOutsideForm",
        "positiveTabindex",
        "missingFocusIndicator",
        "missingPageTitle",
    ],
    Understandable: [
        "unlabelledInput",
        "missingAutocomplete",
        "missingLangAttribute",
    ],
    Robust: [
        "missingRole",
        "invalidAriaAttribute",
        "duplicateId",
        "emptyButton",
        "anchorWithoutHref",
        "redundantAriaRole",
        "missingAriaExpanded",
    ],
};
// ============================================================================
// Severity Helper Functions
// ============================================================================
/** Returns the human-readable severity label for use in report tables. */
function severityLabel(s) {
    switch (s) {
        case vscode.DiagnosticSeverity.Error:
            return "Error";
        case vscode.DiagnosticSeverity.Warning:
            return "Warning";
        case vscode.DiagnosticSeverity.Information:
            return "Information";
        case vscode.DiagnosticSeverity.Hint:
            return "Hint";
        default:
            return "Unknown";
    }
}
/** Returns a compact bracketed tag (e.g. `[E]`) for use in Markdown tables. */
function severityTag(s) {
    switch (s) {
        case vscode.DiagnosticSeverity.Error:
            return "[E]";
        case vscode.DiagnosticSeverity.Warning:
            return "[W]";
        case vscode.DiagnosticSeverity.Information:
            return "[I]";
        default:
            return "[-]";
    }
}
/**
 * Calculates a 0–100 accessibility score by applying a weighted penalty for
 * every diagnostic in the provided array.
 *
 * Penalty weights per issue: Error = 10, Warning = 5, Information = 2, Hint = 1.
 * The total penalty is subtracted from 100 and clamped to a minimum of 0.
 *
 * @param diagnostics The diagnostics to score (typically scoped to one file or
 *                    the whole workspace).
 */
function calculateScore(diagnostics) {
    const penalty = diagnostics.reduce((acc, d) => {
        switch (d.severity) {
            case vscode.DiagnosticSeverity.Error:
                return acc + 10;
            case vscode.DiagnosticSeverity.Warning:
                return acc + 3;
            case vscode.DiagnosticSeverity.Information:
                return acc + 1;
            default:
                return acc + 1;
        }
    }, 0);
    return Math.max(0, 100 - Math.min(penalty, 100));
}
/** Converts a numeric score into an A–F grade with a short descriptor. */
function scoreGrade(score) {
    if (score >= 90)
        return "A (Excellent)";
    if (score >= 75)
        return "B (Good)";
    if (score >= 55)
        return "C (Needs Improvement)";
    if (score >= 35)
        return "D (Poor)";
    return "F (Critical Issues Present)";
}
/**
 * Extracts the rule key string from a diagnostic's `code` property.
 * The checker sets `diagnostic.code` to the rule key (e.g. `"missingAlt"`)
 * when creating each diagnostic so that the report generator can look up the
 * corresponding `RULE_META` entry without parsing the message string.
 */
function getRuleKey(diagnostic) {
    return diagnostic.code?.toString() || "unknown";
}
/**
 * Generates a complete Markdown accessibility report from the provided
 * diagnostics and returns it as a string.
 *
 * The report is structured as follows:
 * 1. Overall accessibility score and grade.
 * 2. Issue breakdown by severity.
 * 3. Issues grouped by WCAG principle.
 * 4. Detailed rule reference (description, fix guidance, affected files).
 * 5. Per-file summary table and detailed issue lists (requires `fileMap`).
 * 6. WCAG compliance summary (failing criteria).
 * 7. Prioritised action plan (Critical → Minor phases).
 * 8. Manual testing recommendations.
 * 9. Curated accessibility resources.
 *
 * @param diagnostics All diagnostics to include in the report, typically
 *                    aggregated across the entire workspace.
 * @param fileMap     Optional map of file paths to their diagnostics, used to
 *                    add per-file detail sections to the report.
 * @returns           A Markdown string ready to be opened as a VS Code document.
 */
function generateTextReport(diagnostics, fileMap) {
    const stats = (0, allyChecker_1.getA11yStatistics)(diagnostics);
    const score = calculateScore(diagnostics);
    const grade = scoreGrade(score);
    const now = new Date();
    const date = now.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
    const time = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
    });
    const errorCount = diagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Error).length;
    const warningCount = diagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Warning).length;
    const infoCount = diagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Information).length;
    const hintCount = diagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Hint).length;
    const autoFixableCount = diagnostics.filter((d) => {
        const key = getRuleKey(d);
        const meta = RULE_META[key];
        return meta?.autoFixable ?? false;
    }).length;
    const filesChecked = fileMap ? Object.keys(fileMap).length : "N/A";
    const filesWithIssues = fileMap
        ? Object.values(fileMap).filter((diags) => diags.length > 0).length
        : "N/A";
    // === Header === //
    let r = "";
    r += `# Accessibility Report\n\n`;
    r += `> Generated on **${date}** at **${time}**\n\n`;
    r += `---\n\n`;
    // === Accessibility Score === //
    r += `## Overall Accessibility Score\n\n`;
    r += `> Weighted penalty: errors ×10, warnings ×3, info ×1 (capped at 100)\n\n`;
    r += `| Metric | Value |\n`;
    r += `|--------|-------|\n`;
    r += `| **Score** | ${score} / 100 |\n`;
    r += `| **Grade** | ${grade} |\n`;
    r += `| **Total Issues** | ${stats.total} |\n`;
    r += `| **Auto-Fixable Issues** | ${autoFixableCount} of ${stats.total} |\n`;
    r += `| **Files Checked** | ${filesChecked} |\n`;
    r += `| **Files With Issues** | ${filesWithIssues} |\n\n`;
    const scoreBar = buildProgressBar(score);
    r += `**Visual score:** \`${scoreBar}\` ${score}/100\n\n`;
    r += `---\n\n`;
    // === Severity Summary === //
    r += `## Issue Breakdown by Severity\n\n`;
    r += `| Severity | Count | Description |\n`;
    r += `|----------|-------|-------------|\n`;
    r += `| [E] Error | **${errorCount}** | Must fix - directly blocks accessibility |\n`;
    r += `| [W] Warning | **${warningCount}** | Should fix - significant usability impact |\n`;
    r += `| [I] Information | **${infoCount}** | Consider fixing - best-practice improvement |\n`;
    r += `| [-] Hint | **${hintCount}** | Optional - minor enhancement |\n\n`;
    r += `---\n\n`;
    // === Issues by WCAG Principle === //
    r += `## Issues by WCAG Principle\n\n`;
    const principleOrder = [
        "Perceivable",
        "Operable",
        "Understandable",
        "Robust",
    ];
    for (const principle of principleOrder) {
        const ruleKeys = PRINCIPLES[principle] ?? [];
        const matching = diagnostics.filter((d) => ruleKeys.includes(getRuleKey(d)));
        const principleCount = matching.length;
        r += `### ${principle} - ${principleCount} issue${principleCount !== 1 ? "s" : ""}\n\n`;
        if (principleCount === 0) {
            r += `(/) No issues found for this principle.\n\n`;
            continue;
        }
        // Group by rule
        const byRule = {};
        matching.forEach((d) => {
            const k = getRuleKey(d);
            (byRule[k] ?? (byRule[k] = [])).push(d);
        });
        r += `| Rule | Impact | Level | Occurrences |\n`;
        r += `|------|--------|-------|-------------|\n`;
        for (const [key, diags] of Object.entries(byRule)) {
            const meta = RULE_META[key];
            const impact = meta?.impact ?? "Unknown";
            const level = meta?.level ?? "-";
            r += `| ${meta?.label ?? key} | ${impact} | WCAG ${level} | ${diags.length} |\n`;
        }
        r += `\n`;
    }
    r += `---\n\n`;
    // === Detailed Issue Reference === //
    r += `## Detailed Issue Reference\n\n`;
    r += `Each rule listed below includes its WCAG criterion, a description of why it matters, and how to fix it.\n\n`;
    const foundRuleKeys = [
        ...new Set(diagnostics.map((d) => getRuleKey(d))),
    ].sort();
    if (foundRuleKeys.length === 0) {
        r += `(/) No issues detected across all checked files.\n\n`;
    }
    else {
        for (const key of foundRuleKeys) {
            const meta = RULE_META[key];
            const ruleDiags = diagnostics.filter((d) => getRuleKey(d) === key);
            const ruleErrors = ruleDiags.filter((d) => d.severity === vscode.DiagnosticSeverity.Error).length;
            const ruleWarns = ruleDiags.filter((d) => d.severity === vscode.DiagnosticSeverity.Warning).length;
            r += `### ${meta ? meta.label : key}\n\n`;
            if (meta) {
                r += `| Property | Detail |\n`;
                r += `|----------|--------|\n`;
                r += `| **WCAG Criterion** | [${meta.wcag}](${meta.wcagUrl}) |\n`;
                r += `| **WCAG Level** | ${meta.level} |\n`;
                r += `| **Principle** | ${meta.principle} |\n`;
                r += `| **Impact** | ${meta.impact} |\n`;
                r += `| **Auto-Fixable** | ${meta.autoFixable ? "[Yes]" : "[No]"} |\n`;
                r += `| **Occurrences** | ${ruleDiags.length} (${ruleErrors} error${ruleErrors !== 1 ? "s" : ""}, ${ruleWarns} warning${ruleWarns !== 1 ? "s" : ""}) |\n\n`;
                r += `**Why it matters:** ${meta.description}\n\n`;
                r += `**How to fix:** ${meta.howToFix}\n\n`;
            }
            else {
                r += `**Occurrences:** ${ruleDiags.length}\n\n`;
            }
            // Per-file occurrence table (when fileMap is available)
            if (fileMap) {
                const fileOccurrences = [];
                for (const [filePath, fileDiags] of Object.entries(fileMap)) {
                    const matching = fileDiags.filter((d) => getRuleKey(d) === key);
                    if (matching.length > 0) {
                        fileOccurrences.push({
                            file: vscode.workspace.asRelativePath(filePath),
                            lines: matching
                                .map((d) => d.range.start.line + 1)
                                .sort((a, b) => a - b),
                        });
                    }
                }
                if (fileOccurrences.length > 0) {
                    r += `**Affected files:**\n\n`;
                    r += `| File | Lines |\n`;
                    r += `|------|-------|\n`;
                    for (const { file, lines } of fileOccurrences) {
                        r += `| \`${file}\` | ${lines.join(", ")} |\n`;
                    }
                    r += `\n`;
                }
            }
        }
    }
    r += `---\n\n`;
    // === Per-File Summary === //
    if (fileMap && Object.keys(fileMap).length > 0) {
        r += `## Per-File Summary\n\n`;
        r += `Files are sorted by issue count (most issues first).\n\n`;
        const fileSummaries = Object.entries(fileMap)
            .map(([filePath, fileDiags]) => ({
            file: vscode.workspace.asRelativePath(filePath),
            diags: fileDiags,
            score: calculateScore(fileDiags),
            errors: fileDiags.filter((d) => d.severity === vscode.DiagnosticSeverity.Error).length,
            warnings: fileDiags.filter((d) => d.severity === vscode.DiagnosticSeverity.Warning).length,
        }))
            .sort((a, b) => b.diags.length - a.diags.length);
        r += `| File | Score | [E] Errors | [W] Warnings | Total Issues |\n`;
        r += `|------|-------|------------|--------------|-------------|\n`;
        for (const fs of fileSummaries) {
            const icon = fs.diags.length === 0 ? "(/)" : fs.errors > 0 ? "[E]" : "[W]";
            r += `| ${icon} \`${fs.file}\` | ${fs.score}/100 | ${fs.errors} | ${fs.warnings} | ${fs.diags.length} |\n`;
        }
        r += `\n`;
        // Per-file detail
        r += `### Detailed Per-File Issue Lists\n\n`;
        for (const { file, diags } of fileSummaries) {
            if (diags.length === 0)
                continue;
            r += `#### \`${file}\` - ${diags.length} issue${diags.length !== 1 ? "s" : ""}\n\n`;
            const sorted = [...diags].sort((a, b) => {
                if (a.severity !== b.severity)
                    return a.severity - b.severity;
                return a.range.start.line - b.range.start.line;
            });
            r += `| Line | Severity | Rule | Message |\n`;
            r += `|------|----------|------|---------|\n`;
            for (const d of sorted) {
                const line = d.range.start.line + 1;
                const sev = `${severityTag(d.severity)} ${severityLabel(d.severity)}`;
                const key = getRuleKey(d);
                const meta = RULE_META[key];
                const label = meta?.label ?? key;
                // Truncate very long messages for readability
                const msg = d.message.length > 100 ? d.message.slice(0, 97) + "..." : d.message;
                r += `| ${line} | ${sev} | ${label} | ${msg} |\n`;
            }
            r += `\n`;
        }
        r += `---\n\n`;
    }
    // === WCAG Compliance Summary === //
    r += `## WCAG Compliance Summary\n\n`;
    r += buildWcagComplianceSummary(diagnostics);
    r += `\n---\n\n`;
    // === Prioritised Action Plan === //
    r += `## Prioritised Action Plan\n\n`;
    r += buildActionPlan(diagnostics);
    r += `\n---\n\n`;
    // === Testing Recommendations === //
    r += `## Testing Recommendations\n\n`;
    r += buildTestingRecommendations(errorCount, warningCount, stats.total);
    r += `\n---\n\n`;
    // === Resources === //
    r += `## Resources\n\n`;
    r += `- [WCAG 2.1 Quick Reference](https://www.w3.org/WAI/WCAG21/quickref/)\n`;
    r += `- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)\n`;
    r += `- [Accessible Rich Internet Applications (ARIA) Spec](https://www.w3.org/TR/wai-aria/)\n`;
    r += `- [axe DevTools Browser Extension](https://www.deque.com/axe/devtools/)\n`;
    r += `- [NVDA Screen Reader (Windows)](https://www.nvaccess.org/)\n`;
    r += `- [VoiceOver (macOS/iOS)](https://support.apple.com/guide/voiceover/welcome/mac)\n`;
    r += `- [Lighthouse Accessibility Audit](https://developer.chrome.com/docs/lighthouse/accessibility/)\n`;
    r += `- [WAVE Web Accessibility Evaluation Tool](https://wave.webaim.org/)\n\n`;
    r += `---\n\n`;
    r += `*Report generated by Accessibility Assistant for VS Code.*\n`;
    return r;
}
/**
 * Renders a 20-character ASCII progress bar using `#` for filled segments and
 * `.` for empty ones, proportional to the given score (0–100).
 * Used in the overall score section of the report for a quick visual read.
 */
function buildProgressBar(score) {
    const filled = Math.round(score / 5);
    const empty = 20 - filled;
    return "#".repeat(filled) + ".".repeat(empty);
}
/**
 * Produces a Markdown table listing every WCAG 2.1 success criterion that has
 * at least one failing diagnostic, along with its conformance level and the
 * number of occurrences. Criteria are sorted by occurrence count (most
 * frequent first) so the most pressing failures appear at the top.
 *
 * Returns a short pass message when no failing criteria are found.
 *
 * @param diagnostics The full set of diagnostics to analyse.
 */
function buildWcagComplianceSummary(diagnostics) {
    // Collect all WCAG criteria referenced in found issues
    const criteriaMap = {};
    diagnostics.forEach((d) => {
        const key = getRuleKey(d);
        const meta = RULE_META[key];
        if (!meta)
            return;
        const criterion = meta.wcag;
        if (!criteriaMap[criterion]) {
            criteriaMap[criterion] = { level: meta.level, count: 0, rules: [] };
        }
        criteriaMap[criterion].count++;
        if (!criteriaMap[criterion].rules.includes(meta.label)) {
            criteriaMap[criterion].rules.push(meta.label);
        }
    });
    if (Object.keys(criteriaMap).length === 0) {
        return "(/) All checked WCAG criteria pass.\n";
    }
    let s = `The following WCAG 2.1 success criteria have **failing** instances:\n\n`;
    s += `| Status | WCAG Criterion | Level | Occurrences | Affected Rules |\n`;
    s += `|--------|----------------|-------|-------------|----------------|\n`;
    const sorted = Object.entries(criteriaMap).sort(([, a], [, b]) => b.count - a.count);
    for (const [criterion, data] of sorted) {
        s += `| FAIL | ${criterion} | ${data.level} | ${data.count} | ${data.rules.join(", ")} |\n`;
    }
    return s;
}
/**
 * Generates a phased action plan that groups outstanding issues by their
 * impact level (Critical → Serious → Moderate → Minor), with each phase
 * listing the specific rules to fix, their occurrence counts, the recommended
 * fix, and whether the extension can auto-fix them.
 *
 * Empty impact groups are omitted. Phase numbers are assigned sequentially
 * based on which groups are non-empty rather than being fixed (so if there are
 * no Critical issues, Phase 1 covers Serious issues).
 *
 * @param diagnostics The diagnostics to build the plan from.
 */
function buildActionPlan(diagnostics) {
    if (diagnostics.length === 0) {
        return "(/) No issues to address. Keep up the great work!\n";
    }
    // Group by impact
    const byImpact = {
        Critical: [],
        Serious: [],
        Moderate: [],
        Minor: [],
    };
    const ruleKeysSeen = [...new Set(diagnostics.map(getRuleKey))];
    ruleKeysSeen.forEach((key) => {
        const meta = RULE_META[key];
        const count = diagnostics.filter((d) => getRuleKey(d) === key).length;
        const impact = meta?.impact ?? "Minor";
        byImpact[impact]?.push({ key, label: meta?.label ?? key, count });
    });
    let s = "";
    const impactOrder = ["Critical", "Serious", "Moderate", "Minor"];
    let step = 1;
    for (const impact of impactOrder) {
        const rules = byImpact[impact];
        if (rules.length === 0)
            continue;
        s += `### Phase ${step}: Address ${impact} Issues\n\n`;
        for (const { key, label, count } of rules.sort((a, b) => b.count - a.count)) {
            const meta = RULE_META[key];
            s += `- **${label}** (${count} occurrence${count !== 1 ? "s" : ""})\n`;
            if (meta) {
                s += `  - _Fix:_ ${meta.howToFix}\n`;
                s += `  - _Auto-fixable:_ ${meta.autoFixable ? "Yes - use the Quick Fix action in the editor" : "No - manual fix required"}\n`;
            }
        }
        s += `\n`;
        step++;
    }
    return s;
}
/**
 * Produces a fixed set of manual and tool-assisted testing recommendations
 * covering screen readers, keyboard navigation, colour contrast verification,
 * zoom/reflow testing, automated audit tools, and CI/CD integration.
 *
 * Appends a context-sensitive callout at the end: an urgent warning if errors
 * were found, an advisory note if only warnings exist, or a passing message
 * if no issues were detected.
 *
 * @param errorCount   Number of Error-severity diagnostics in the workspace.
 * @param warningCount Number of Warning-severity diagnostics in the workspace.
 * @param total        Total diagnostic count across all severities.
 */
function buildTestingRecommendations(errorCount, warningCount, total) {
    let s = "In addition to automated checks, the following manual and tool-assisted tests are recommended:\n\n";
    s += `**1. Screen Reader Testing**\n`;
    s += `Test with at least two screen readers to cover the widest user base:\n`;
    s += `- **NVDA + Firefox** (Windows) - free, widely used\n`;
    s += `- **JAWS + Chrome** (Windows) - most common in enterprise\n`;
    s += `- **VoiceOver + Safari** (macOS / iOS) - essential for Apple device users\n`;
    s += `- **TalkBack** (Android) - for mobile web\n\n`;
    s += `**2. Keyboard Navigation Testing**\n`;
    s += `- Navigate the entire page using only Tab, Shift+Tab, Enter, Space, and arrow keys.\n`;
    s += `- Ensure every interactive element is reachable and visually focused.\n`;
    s += `- Ensure no keyboard traps exist.\n\n`;
    s += `**3. Colour Contrast Verification**\n`;
    s += `- Use [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) or the built-in browser DevTools.\n`;
    s += `- Normal text: minimum **4.5:1** contrast ratio.\n`;
    s += `- Large text (18pt+ or 14pt+ bold): minimum **3:1** contrast ratio.\n\n`;
    s += `**4. Zoom and Reflow Testing**\n`;
    s += `- Increase browser zoom to 200% and confirm no content is clipped or overlapping (WCAG 1.4.4).\n`;
    s += `- Test at 400% zoom for reflow compliance (WCAG 1.4.10).\n\n`;
    s += `**5. Automated Audit Tools**\n`;
    s += `- Run a [Lighthouse](https://developer.chrome.com/docs/lighthouse/) accessibility audit in Chrome DevTools.\n`;
    s += `- Use the [axe DevTools](https://www.deque.com/axe/devtools/) browser extension for deep automated scanning.\n`;
    s += `- Use [WAVE](https://wave.webaim.org/) for a visual in-page overlay of issues.\n\n`;
    s += `**6. CI/CD Integration**\n`;
    s += `- Add [axe-core](https://github.com/dequelabs/axe-core) or [Pa11y](https://pa11y.org/) to your test pipeline.\n`;
    s += `- Fail builds on Error-level accessibility violations to prevent regressions.\n\n`;
    if (errorCount > 0) {
        s += `> [!] **${errorCount} error-level issue${errorCount !== 1 ? "s" : ""} detected.** These should be fixed before any public release as they directly prevent access for some users.\n\n`;
    }
    else if (warningCount > 0) {
        s += `> [i] **${warningCount} warning-level issue${warningCount !== 1 ? "s" : ""} detected.** No critical blockers, but these should be addressed to meet WCAG AA compliance.\n\n`;
    }
    else if (total === 0) {
        s += `> (/) **No issues detected.** Continue with manual and screen-reader testing to confirm full accessibility.\n\n`;
    }
    return s;
}
