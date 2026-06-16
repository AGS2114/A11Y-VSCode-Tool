"use strict";
/**
 * Diagnostics Messages - Accessibility Assistant
 *
 * Purpose:
 * Central registry of every accessibility rule's user-facing metadata.
 * Each entry defines the short message shown in the Problems panel, a longer
 * explanation surfaced in the hover tooltip, the WCAG success criterion and
 * link, the default severity, and the UI category used to group rules in the
 * Settings webview.
 *
 * Usage:
 * - The checker (allyChecker.tsx) uses the message strings for diagnostic
 *   deduplication and for mapping diagnostics back to rule keys in statistics.
 * - The auto-fixer (autoFixes.tsx) matches diagnostic messages to select the
 *   correct fixer function.
 * - The hover provider (extension.tsx) calls getMarkdownMessage() to build
 *   the rich tooltip shown when the developer hovers over a flagged range.
 * - The Settings and Dashboard webviews import category and severity data to
 *   build their filter UI.
 *
 * Conventions:
 * - `message` is the short Problems-panel string. Fixer routing uses exact or
 *   startsWith matching, so these must not be changed without updating autoFixes.tsx.
 * - `severity` uses lowercase string literals ("error" | "warning" | "info")
 *   rather than the VSCode enum so the object can be serialised to JSON for
 *   the webview without a vscode dependency.
 * - `category` groups rules in the Settings webview. Adding a new category
 *   automatically creates a new section without any UI code changes.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.diagnosticsMessages = void 0;
exports.getMarkdownMessage = getMarkdownMessage;
exports.getDiagnosticsByCategory = getDiagnosticsByCategory;
exports.getAllCategories = getAllCategories;
exports.getDiagnosticsBySeverity = getDiagnosticsBySeverity;
exports.diagnosticsMessages = {
    // === RULES === //
    missingAlt: {
        message: "Image missing alt or aria-label",
        explanation: 'Images must include a descriptive alt attribute or aria-label to support screen readers. Use empty alt="" for decorative images.',
        criterion: "WCAG 1.1.1 - Non-text Content",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#non-text-content",
        severity: "error",
        category: "Images & Media",
    },
    unlabelledInput: {
        message: "Input missing accessible label",
        explanation: "Form inputs should include an aria-label, aria-labelledby, or be associated with a <label> element using an id attribute.",
        criterion: "WCAG 4.1.2 - Name, Role, Value",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#name-role-value",
        severity: "error",
        category: "Forms",
    },
    missingRole: {
        message: "Interactive element missing ARIA role",
        explanation: "Elements like div or span with event handlers (onClick, onChange, etc.) must have appropriate ARIA roles (button, textbox, etc.) to ensure accessibility.",
        criterion: "WCAG 4.1.2 - Name, Role, Value",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#name-role-value",
        severity: "warning",
        category: "ARIA & Semantics",
    },
    lowContrast: {
        message: "Possible low colour contrast",
        explanation: "Foreground and background colours must meet the minimum contrast ratio of 4.5:1 for normal text (3:1 for large text) to ensure readability.",
        criterion: "WCAG 1.4.3 - Contrast (Minimum)",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#contrast-minimum",
        severity: "warning",
        category: "Visual Design",
    },
    missingLinkText: {
        message: "Link has no accessible text",
        explanation: "Links must contain text content or have an aria-label to describe their purpose to screen reader users.",
        criterion: "WCAG 2.4.4 - Link Purpose (In Context)",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#link-purpose-in-context",
        severity: "error",
        category: "Navigation",
    },
    emptyButton: {
        message: "Button has no accessible text",
        explanation: "Buttons must contain text content or have an aria-label to communicate their purpose to screen reader users.",
        criterion: "WCAG 4.1.2 - Name, Role, Value",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#name-role-value",
        severity: "error",
        category: "Interactive Elements",
    },
    missingTableHeaders: {
        message: "Table missing header cells",
        explanation: 'Data tables should use <th> elements or role="columnheader" to define header cells, helping screen readers navigate table content.',
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "warning",
        category: "Tables & Data",
    },
    invalidAriaAttribute: {
        message: "Invalid or misspelled ARIA attribute",
        explanation: "Only valid ARIA attributes should be used. Invalid attributes are ignored by assistive technologies and may indicate typos.",
        criterion: "WCAG 4.1.2 - Name, Role, Value",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#name-role-value",
        severity: "warning",
        category: "ARIA & Semantics",
    },
    duplicateId: {
        message: "Duplicate ID attribute detected",
        explanation: "ID attributes must be unique within a document. Duplicate IDs can break assistive technology associations and form label connections.",
        criterion: "WCAG 4.1.1 - Parsing",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#parsing",
        severity: "error",
        category: "Document Structure",
    },
    missingFormLabel: {
        message: "Form control missing label association",
        explanation: "Select and textarea elements should have an aria-label or an id that associates them with a <label> element.",
        criterion: "WCAG 3.3.2 - Labels or Instructions",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#labels-or-instructions",
        severity: "error",
        category: "Forms",
    },
    poorHeadingHierarchy: {
        message: "Heading hierarchy skip detected",
        explanation: "Headings should follow a logical hierarchy (h1 → h2 → h3) without skipping levels. This helps screen reader users understand document structure.",
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "warning",
        category: "Document Structure",
    },
    missingLangAttribute: {
        message: "HTML element missing lang attribute",
        explanation: "The <html> tag should have a lang attribute to specify the page language, enabling proper pronunciation by screen readers.",
        criterion: "WCAG 3.1.1 - Language of Page",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#language-of-page",
        severity: "error",
        category: "Document Structure",
    },
    missingSkipLink: {
        message: "Page missing skip navigation link",
        explanation: 'Pages should include a skip link (e.g., <a href="#main">) to allow keyboard users to bypass repetitive navigation.',
        criterion: "WCAG 2.4.1 - Bypass Blocks",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#bypass-blocks",
        severity: "info",
        category: "Navigation",
    },
    nonSemanticContainer: {
        message: "Consider using semantic HTML instead of generic div/span",
        explanation: "Using semantic HTML elements like <nav>, <main>, <section>, <article>, <button>, or <a> instead of generic <div> and <span> improves accessibility by providing meaningful structure and context to assistive technologies.",
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "info",
        category: "Semantic HTML",
    },
    missingMainLandmark: {
        message: "Page missing main landmark",
        explanation: 'Pages should have one <main> element or role="main" to identify the primary content area. This helps screen reader users quickly navigate to the main content and skip repetitive elements.',
        criterion: "WCAG 2.4.1 - Bypass Blocks",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#bypass-blocks",
        severity: "warning",
        category: "Document Structure",
    },
    multipleMainLandmarks: {
        message: "Multiple main landmarks detected (should be unique)",
        explanation: 'A page should have only ONE <main> element or role="main". Multiple main landmarks confuse assistive technologies and violate ARIA specifications. Consider using <section> for secondary content areas.',
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "error",
        category: "Document Structure",
    },
    listItemOutsideList: {
        message: "List item must be inside ul, ol, or menu",
        explanation: "<li> elements must be direct children of <ul>, <ol>, or <menu> elements. Orphaned list items violate HTML specification and confuse screen readers about document structure.",
        criterion: "WCAG 4.1.1 - Parsing",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#parsing",
        severity: "error",
        category: "Semantic HTML",
    },
    missingNavLandmark: {
        message: "Navigation list should use <nav> element",
        explanation: "Navigation menus should be wrapped in a <nav> element or have role='navigation' to help screen reader users identify and skip navigation sections.",
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "info",
        category: "Semantic HTML",
    },
    submitButtonOutsideForm: {
        message: "Submit button should be inside a form element",
        explanation: 'Buttons with type="submit" should be placed inside <form> elements to establish proper semantic relationships and enable form submission behaviour.',
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "warning",
        category: "Forms",
    },
    anchorWithoutHref: {
        message: "Anchor without href should be a button instead",
        explanation: "<a> tags without href attributes don't provide link semantics and won't be keyboard accessible. Use <button> for interactive elements that don't navigate.",
        criterion: "WCAG 4.1.2 - Name, Role, Value",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#name-role-value",
        severity: "warning",
        category: "Interactive Elements",
    },
    positiveTabindex: {
        message: "Positive tabindex can disrupt keyboard navigation",
        explanation: "Using tabindex values greater than 0 disrupts the natural tab order and creates keyboard traps. Use tabindex='0' for focusable elements or tabindex='-1' to remove from tab order.",
        criterion: "WCAG 2.4.3 - Focus Order",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#focus-order",
        severity: "warning",
        category: "Keyboard Navigation",
    },
    missingFocusIndicator: {
        message: "Focus outline removed without visible alternative",
        explanation: "Removing focus outlines (outline: none) without providing an alternative visual indicator makes it impossible for keyboard users to track their location on the page.",
        criterion: "WCAG 2.4.7 - Focus Visible",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#focus-visible",
        severity: "warning",
        category: "Visual Design",
    },
    videoWithoutCaptions: {
        message: "Video missing captions track",
        explanation: '<video> elements should include a <track kind="captions"> element to provide captions for deaf and hard-of-hearing users.',
        criterion: "WCAG 1.2.2 - Captions (Prerecorded)",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#captions-prerecorded",
        severity: "error",
        category: "Images & Media",
    },
    redundantAriaRole: {
        message: "Redundant ARIA role (element already has this semantic)",
        explanation: "Don't add ARIA roles that duplicate native HTML semantics (e.g., role='button' on <button>). This is redundant and can cause issues if the role conflicts with native behaviour.",
        criterion: "ARIA 2.1 - No ARIA is better than Bad ARIA",
        link: "https://www.w3.org/TR/using-aria/#rule1",
        severity: "info",
        category: "ARIA & Semantics",
    },
    missingAriaExpanded: {
        message: "Expandable element should have aria-expanded attribute",
        explanation: "Interactive elements that expand or collapse content should use aria-expanded to communicate their state to screen reader users.",
        criterion: "WCAG 4.1.2 - Name, Role, Value",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#name-role-value",
        severity: "warning",
        category: "ARIA & Semantics",
    },
    missingPageTitle: {
        message: "Page missing descriptive title",
        explanation: "Every HTML page should have a descriptive <title> element in the <head> to help users understand the page's purpose and navigate browser tabs.",
        criterion: "WCAG 2.4.2 - Page Titled",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#page-titled",
        severity: "error",
        category: "Document Structure",
    },
    emptyHeading: {
        message: "Heading element is empty",
        explanation: "Heading elements (<h1> through <h6>) must contain text content or have an aria-label to provide context to screen reader users.",
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "error",
        category: "Document Structure",
    },
    headingUsedForStyling: {
        message: "Heading may be used for styling instead of structure",
        explanation: "Headings should represent document structure, not just visual styling. Very short headings or headings that don't introduce content sections may confuse screen reader users.",
        criterion: "WCAG 1.3.1 - Info and Relationships",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships",
        severity: "info",
        category: "Document Structure",
    },
    missingAutocomplete: {
        message: "Input missing autocomplete attribute for personal data",
        explanation: "Input fields that collect personal information (name, email, phone, address, etc.) should include an autocomplete attribute to help users fill forms more easily, especially those with cognitive disabilities.",
        criterion: "WCAG 1.3.5 - Identify Input Purpose",
        link: "https://www.w3.org/WAI/WCAG22/quickref/#identify-input-purpose",
        severity: "warning",
        category: "Forms",
    },
};
/**
 * Builds a Markdown string for the VSCode hover tooltip shown when the developer
 * hovers over a flagged range. Includes the rule message, category, severity,
 * WCAG criterion, full explanation, a "Learn more" link, and - when uri and
 * lineNumber are provided - an inline command link to apply the auto-fix.
 */
function getMarkdownMessage(key, uri, lineNumber) {
    const diag = exports.diagnosticsMessages[key];
    // The command URI encodes the rule key, file URI, and line number so the
    // a11y.autoFix command handler can look up the correct diagnostic and fixer
    const fixCommand = uri && lineNumber !== undefined
        ? `[Apply auto-fix](command:a11y.autoFix?${encodeURIComponent(JSON.stringify({ uri, key, line: lineNumber }))})`
        : "";
    const categoryBadge = `**Category:** ${diag.category}`;
    const severityBadge = `**Severity:** ${diag.severity.toUpperCase()}`;
    return `**${diag.message}**\n\n${categoryBadge} | ${severityBadge}\n\n_${diag.criterion}_\n\n${diag.explanation}\n\n[ Learn more](${diag.link})\n\n${fixCommand}`;
}
/**
 * Returns all rule keys that belong to the given category.
 * Used by the Settings webview to build category-grouped rule lists.
 */
function getDiagnosticsByCategory(category) {
    return Object.keys(exports.diagnosticsMessages).filter((key) => exports.diagnosticsMessages[key].category === category);
}
/**
 * Returns a sorted, deduplicated list of all categories defined across all rules.
 * Used by the Settings webview to determine which category sections to render -
 * adding a new category to a rule entry automatically creates a new section.
 */
function getAllCategories() {
    const categories = new Set();
    Object.keys(exports.diagnosticsMessages).forEach((key) => {
        categories.add(exports.diagnosticsMessages[key].category);
    });
    return Array.from(categories).sort();
}
/**
 * Returns all rule keys with the given severity string.
 * Used by the Settings webview severity filter pills.
 */
function getDiagnosticsBySeverity(severity) {
    return Object.keys(exports.diagnosticsMessages).filter((key) => exports.diagnosticsMessages[key].severity === severity);
}
