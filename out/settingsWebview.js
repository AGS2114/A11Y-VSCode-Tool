"use strict";
/**
 * Settings Webview - Accessibility Assistant
 *
 * Purpose:
 * Generates the full HTML string for the settings panel (`a11y.openSettings`).
 * The panel lets developers enable or disable individual accessibility rules,
 * adjust severity filters, and manage the list of files that should be checked.
 *
 * Like the dashboard, the entire UI - markup, CSS, and client-side JavaScript -
 * is returned as a single self-contained string. The webview communicates back
 * to the extension host via `vscode.postMessage` with a `"updateSettings"`
 * command whenever the user saves, which triggers `config.update` calls and
 * (if the extension is enabled) a full workspace rescan.
 *
 * Current workspace configuration values are read and embedded into the HTML
 * at generation time so the UI reflects the user's existing settings on first
 * load. The client-side `saveSettings` function reads the current checkbox
 * states and serialises them back to the extension host on every save.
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
exports.generateSettingsHTML = generateSettingsHTML;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("./diagnosticsMessages");
/**
 * Inline SVG icons embedded directly into the generated HTML.
 * Kept as a typed `const` object so TypeScript can enforce that only the
 * four defined keys (`search`, `file`, `close`, `add`) are referenced.
 * All icons include `aria-hidden="true"` since they are decorative.
 */
const ICONS = {
    search: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path fill-rule="evenodd" clip-rule="evenodd"
      d="M6.5 1a5.5 5.5 0 1 0 3.45 9.863l2.844 2.844a.75.75 0 1 0 1.06-1.06l-2.843-2.844A5.5 5.5 0 0 0 6.5 1ZM2.5 6.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
      fill="currentColor"/>
  </svg>`,
    file: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path fill-rule="evenodd" clip-rule="evenodd"
      d="M3 1.5A1.5 1.5 0 0 1 4.5 0h5.086a1.5 1.5 0 0 1 1.06.44l2.915 2.914A1.5 1.5 0 0 1 14 4.414V14.5A1.5 1.5 0 0 1 12.5 16h-8A1.5 1.5 0 0 1 3 14.5v-13Zm1.5-.5a.5.5 0 0 0-.5.5v13a.5.5 0 0 0 .5.5h8a.5.5 0 0 0 .5-.5V4.414a.5.5 0 0 0-.146-.353L10.44 1.146A.5.5 0 0 0 10.086 1H4.5ZM5 5.75a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5A.75.75 0 0 1 5 5.75Zm0 3a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5A.75.75 0 0 1 5 8.75Zm0 3a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5A.75.75 0 0 1 5 11.75Z"
      fill="currentColor"/>
  </svg>`,
    close: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path fill-rule="evenodd" clip-rule="evenodd"
      d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"
      fill="currentColor"/>
  </svg>`,
    add: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path fill-rule="evenodd" clip-rule="evenodd"
      d="M8 1.75a.75.75 0 0 1 .75.75v4.75h4.75a.75.75 0 0 1 0 1.5H8.75v4.75a.75.75 0 0 1-1.5 0V8.75H2.5a.75.75 0 0 1 0-1.5h4.75V2.5A.75.75 0 0 1 8 1.75Z"
      fill="currentColor"/>
  </svg>`,
};
/**
 * Builds and returns the complete HTML document for the settings panel.
 *
 * Reads the current `a11yAssistant` workspace configuration at call time to
 * pre-populate the rule toggle switches and the checked-files list. Rules are
 * grouped by category (as defined in `diagnosticsMessages`) and each row
 * displays the rule name, severity badge, and WCAG criterion.
 *
 * The generated page includes:
 * - A live search input that filters rules by name, criterion, or severity.
 * - Severity filter pills to narrow rules by Error / Warning / Info.
 * - Toggle switches for each individual rule, wired to `saveSettings()`.
 * - A "File Scope" card for managing the `checkedFiles` allowlist with
 *   add/remove functionality backed by `cfAdd` / `cfRemove` JavaScript.
 * - Bulk actions: Select All, Deselect All, Reset to Defaults.
 *
 * @returns A self-contained HTML string ready for assignment to
 *          `webviewPanel.webview.html`.
 */
function generateSettingsHTML() {
    const categories = (0, diagnosticsMessages_1.getAllCategories)();
    const allRules = Object.keys(diagnosticsMessages_1.diagnosticsMessages);
    const config = vscode.workspace.getConfiguration("a11yAssistant");
    const enabledRules = config.get("enabledRules") || [];
    const cfInsp = config.inspect("checkedFiles");
    const checkedFiles = (cfInsp?.workspaceValue?.length ? cfInsp.workspaceValue : undefined) ??
        (cfInsp?.globalValue?.length ? cfInsp.globalValue : undefined) ??
        cfInsp?.defaultValue ??
        [];
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        * { box-sizing: border-box; }

        .skip-link {
            position: absolute;
            top: -40px;
            left: 0;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            padding: 8px 16px;
            text-decoration: none;
            border-radius: 4px;
            z-index: 100;
        }
        .skip-link:focus { top: 0; outline: 2px solid var(--vscode-focusBorder); }

        body { 
            font-family: var(--vscode-font-family); 
            padding: 0 30px 60px;
            max-width: 860px;
            background: var(--vscode-editor-background);
            color: var(--vscode-foreground);
            line-height: 1.6;
        }

        /* Search + filter row */
        .search-container {
            margin: 0 0 16px 0;
            padding: 12px 14px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
        }
        .search-label {
            display: block;
            font-weight: 600;
            margin-bottom: 8px;
            color: var(--vscode-foreground);
        }
        .search-row {
            display: flex;
            gap: 10px;
            align-items: center;
            flex-wrap: wrap;
        }
        .search-input {
            flex: 1;
            min-width: 200px;
            padding: 10px 12px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-size: 14px;
            font-family: var(--vscode-font-family);
            transition: border-color 0.2s ease;
        }
        .search-input:focus {
            outline: none;
            border-color: var(--vscode-focusBorder);
            box-shadow: 0 0 0 2px rgba(14, 99, 156, 0.2);
        }
        .search-input::placeholder { color: var(--vscode-input-placeholderForeground); }
        .search-input::-webkit-search-cancel-button {
            -webkit-appearance: none;
            appearance: none;
            height: 16px;
            width: 16px;
            cursor: pointer;
            opacity: 0.7;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23cccccc'%3E%3Cpath d='M8 8.707l3.646 3.647.708-.707L8.707 8l3.647-3.646-.707-.708L8 7.293 4.354 3.646l-.707.707L7.293 8 3.646 11.646l.707.708L8 8.707z'/%3E%3C/svg%3E");
            background-repeat: no-repeat;
            background-position: center;
            background-size: 14px 14px;
        }

        /* Severity filter pills */
        .sev-filter-pills { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
        .sev-pill {
            padding: 6px 12px;
            border-radius: 12px;
            border: 1px solid var(--vscode-panel-border);
            background: var(--vscode-editor-background);
            color: var(--vscode-foreground);
            font-size: 0.82em;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.15s ease;
            font-family: var(--vscode-font-family);
        }
        .sev-pill:hover { border-color: var(--vscode-focusBorder); }
        .sev-pill:focus { outline: 2px solid var(--vscode-focusBorder); outline-offset: 1px; }
        .sev-pill.active { border-color: transparent; color: #fff; }
        .sev-pill[data-sev="all"].active     { background: var(--vscode-button-background); }
        .sev-pill[data-sev="error"].active   { background: #f87171; }
        .sev-pill[data-sev="warning"].active { background: #fb923c; }
        .sev-pill[data-sev="info"].active    { background: #60a5fa; }

        .search-results {
            margin-top: 8px;
            font-size: 0.85em;
            color: var(--vscode-descriptionForeground);
            min-height: 18px;
        }

        .category.hidden  { display: none; }
        .rule-item.hidden { display: none; }

        .search-highlight {
            background-color: rgba(255, 215, 0, 0.3);
            padding: 1px 2px;
            border-radius: 2px;
        }

        /* ── Checked Files card ── */
        .checked-files-card {
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
        }
        .checked-files-card-header {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 11px 16px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        .cf-header-icon {
            display: flex;
            align-items: center;
            color: var(--vscode-textLink-foreground);
            flex-shrink: 0;
        }
        .checked-files-card-header .cf-title-group {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .checked-files-card-header .cf-title {
            font-size: 0.95em;
            font-weight: 700;
            color: var(--vscode-foreground);
            line-height: 1.2;
        }
        .checked-files-card-header .cf-subtitle {
            font-size: 0.75em;
            color: var(--vscode-descriptionForeground);
            font-weight: 400;
        }
        .checked-files-card-header .cf-count {
            font-size: 0.75em;
            font-weight: 700;
            background: var(--vscode-textLink-foreground);
            color: var(--vscode-editor-background);
            border-radius: 10px;
            padding: 2px 9px;
            letter-spacing: 0.02em;
        }
        .checked-files-card-body {
            padding: 4px 0;
        }
        .cf-file-row {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
            transition: background 0.15s ease;
        }
        .cf-file-row:last-child { border-bottom: none; }
        .cf-file-row:hover { background: var(--vscode-list-hoverBackground); }
        .cf-file-icon {
            display: flex;
            align-items: center;
            color: var(--vscode-descriptionForeground);
            flex-shrink: 0;
        }
        .cf-file-dir {
            font-size: 0.8em;
            color: var(--vscode-descriptionForeground);
            font-family: var(--vscode-editor-font-family, monospace);
            flex-shrink: 0;
        }
        .cf-file-name {
            font-size: 0.88em;
            font-weight: 600;
            color: var(--vscode-foreground);
            font-family: var(--vscode-editor-font-family, monospace);
        }
        .cf-file-ext {
            font-size: 0.75em;
            font-weight: 600;
            padding: 1px 7px;
            border-radius: 3px;
            background: rgba(100, 180, 255, 0.15);
            color: #60a5fa;
            margin-left: auto;
            flex-shrink: 0;
            letter-spacing: 0.03em;
        }
        .cf-remove-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            background: none;
            border: 1px solid transparent;
            cursor: pointer;
            color: var(--vscode-descriptionForeground);
            border-radius: 4px;
            padding: 3px;
            flex-shrink: 0;
            transition: all 0.15s ease;
            line-height: 0;
        }
        .cf-remove-btn:hover {
            color: #f87171;
            border-color: rgba(248, 113, 113, 0.4);
            background: rgba(248, 113, 113, 0.08);
        }
        .cf-remove-btn:focus { outline: 2px solid var(--vscode-focusBorder); }
        .cf-empty-state {
            padding: 14px 20px;
            font-size: 0.85em;
            color: var(--vscode-descriptionForeground);
            font-style: italic;
        }
        .checked-files-card-footer {
            padding: 10px 16px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border-top: 1px solid var(--vscode-panel-border);
            display: flex;
            gap: 8px;
            align-items: center;
        }
        .cf-add-input {
            flex: 1;
            padding: 7px 10px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border, var(--vscode-panel-border));
            border-radius: 4px;
            font-size: 0.82em;
            font-family: var(--vscode-editor-font-family, monospace);
            min-width: 0;
        }
        .cf-add-input:focus {
            outline: none;
            border-color: var(--vscode-focusBorder);
            box-shadow: 0 0 0 2px rgba(14, 99, 156, 0.15);
        }
        .cf-add-input::placeholder { color: var(--vscode-input-placeholderForeground); font-style: italic; }
        .cf-add-btn {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 7px 14px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 4px;
            font-size: 0.82em;
            font-weight: 600;
            cursor: pointer;
            white-space: nowrap;
            flex-shrink: 0;
            line-height: 1;
        }
        .cf-add-btn:hover { opacity: 0.88; }
        .cf-add-btn:focus { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }

        .header {
            padding: 28px 0 20px;
            border-bottom: 1px solid var(--vscode-panel-border);
            margin-bottom: 28px;
        }
        h1 {
            color: var(--vscode-foreground);
            font-size: 1.4em;
            margin: 0 0 4px 0;
            font-weight: 600;
            letter-spacing: -0.01em;
        }
        .description {
            color: var(--vscode-descriptionForeground);
            font-size: 0.88em;
            margin: 0;
        }

        /* ── Section layout ── */
        .settings-section {
            margin-bottom: 40px;
        }
        .section-header {
            margin: 0 0 12px 0;
        }
        .section-title {
            font-size: 0.8em;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--vscode-descriptionForeground);
            margin: 0 0 16px 0;
            padding-bottom: 8px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        h2 { color: var(--vscode-foreground); font-size: 1.3em; margin: 25px 0 15px 0; font-weight: 500; }

        .setting-group { margin: 0; }
        .category { 
            background: var(--vscode-editor-inactiveSelectionBackground);
            border: 1px solid var(--vscode-panel-border);
            border-left: 4px solid var(--vscode-textLink-foreground);
            padding: 20px;
            margin: 15px 0;
            border-radius: 6px;
            transition: all 0.3s ease;
        }
        .category:hover {
            border-left-color: var(--vscode-focusBorder);
            background: var(--vscode-list-hoverBackground);
        }
        .category h3 { margin: 0 0 15px 0; color: var(--vscode-textLink-foreground); font-size: 1.1em; font-weight: 600; }

        .rule-item {
            display: flex;
            align-items: flex-start;
            padding: 10px;
            margin: 8px 0;
            border-radius: 4px;
            transition: background 0.2s ease;
        }
        .rule-item:hover { background: var(--vscode-list-hoverBackground); }
        .rule-item:focus-within {
            background: var(--vscode-list-hoverBackground);
            outline: 2px solid var(--vscode-focusBorder);
            outline-offset: -2px;
        }

        label { display: flex; align-items: flex-start; cursor: pointer; flex: 1; margin: 0; }

        input[type="checkbox"] { opacity: 0; width: 0; height: 0; position: absolute; }
        input[type="checkbox"]:focus + .toggle-slider { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }
        input[type="checkbox"]:focus:not(:focus-visible) + .toggle-slider { outline: none; }

        .toggle-switch {
            position: relative;
            display: inline-block;
            width: 44px;
            height: 24px;
            flex-shrink: 0;
            margin-right: 12px;
            margin-top: 2px;
        }
        .toggle-slider {
            position: absolute;
            cursor: pointer;
            top: 0; left: 0; right: 0; bottom: 0;
            background-color: var(--vscode-input-background);
            border: 1px solid var(--vscode-panel-border);
            transition: 0.3s;
            border-radius: 24px;
        }
        .toggle-slider:before {
            position: absolute;
            content: "";
            height: 16px; width: 16px;
            left: 3px; bottom: 3px;
            background-color: var(--vscode-foreground);
            transition: 0.3s;
            border-radius: 50%;
        }
        input[type="checkbox"]:checked + .toggle-slider { background-color: #4ade80; border-color: #4ade80; }
        input[type="checkbox"]:checked + .toggle-slider:before { transform: translateX(20px); background-color: white; }
        .toggle-switch:hover .toggle-slider { border-color: var(--vscode-focusBorder); }

        .rule-info { flex: 1; }
        .rule-name { font-weight: 500; margin-bottom: 4px; color: var(--vscode-foreground); }
        .rule-details { font-size: 0.85em; color: var(--vscode-descriptionForeground); margin-top: 4px; }

        .severity-badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 3px;
            font-size: 0.75em;
            font-weight: 600;
            margin-right: 8px;
            text-transform: uppercase;
        }
        .severity-error   { background: rgba(255, 68, 68, 0.2);   color: #ff4444; }
        .severity-warning { background: rgba(255, 170, 0, 0.2);   color: #ffaa00; }
        .severity-info    { background: rgba(100, 180, 255, 0.2); color: #64b4ff; }

        .button-group {
            display: flex;
            gap: 8px;
            align-items: center;
            padding: 16px 0 0;
        }
        .button-group .btn-save {
            margin-right: 8px;
        }
        button { 
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            cursor: pointer;
            border-radius: 4px;
            font-size: 0.88em;
            font-weight: 500;
            font-family: var(--vscode-font-family);
            transition: background 0.15s ease;
        }
        button:hover { background: var(--vscode-button-hoverBackground); }
        button:focus { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }
        button.secondary {
            background: transparent;
            color: var(--vscode-foreground);
            border: 1px solid var(--vscode-panel-border);
        }
        button.secondary:hover { background: var(--vscode-list-hoverBackground); border-color: var(--vscode-focusBorder); }

        .stats-summary {
            display: flex;
            gap: 1px;
            background: var(--vscode-panel-border);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
            margin: 0 0 24px 0;
        }
        .stat-item {
            flex: 1;
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px 18px;
            background: var(--vscode-editor-inactiveSelectionBackground);
        }
        .stat-value {
            font-size: 1.5em;
            font-weight: 700;
            color: var(--vscode-textLink-foreground);
            line-height: 1;
        }
        .stat-label { font-size: 0.8em; color: var(--vscode-descriptionForeground); }
      </style>
    </head>
    <body>
      <a href="#main-content" class="skip-link">Skip to main content</a>
      <div class="header">
        <h1>Accessibility Assistant</h1>
        <p class="description">Configure which rules are checked and which files are analysed</p>
      </div>


      <section class="settings-section" aria-labelledby="rules-section-title">
        <p class="section-title" id="rules-section-title">Rule Configuration</p>

        <div id="main-content" class="stats-summary" role="region" aria-label="Rule Statistics Summary">
        <div class="stat-item">
          <div class="stat-value" id="total-rules">${allRules.length}</div>
          <div class="stat-label">Total Rules</div>
        </div>
        <div class="stat-item">
          <div class="stat-value" id="enabled-count" aria-live="polite">${enabledRules.length}</div>
          <div class="stat-label">Enabled</div>
        </div>
        <div class="stat-item">
          <div class="stat-value" id="disabled-count" aria-live="polite">${allRules.length - enabledRules.length}</div>
          <div class="stat-label">Disabled</div>
        </div>
      </div>

        <div class="search-container" role="search">
        <label for="rule-search" class="search-label">Search &amp; Filter Rules</label>
        <div class="search-row">
          <input 
            type="search" 
            id="rule-search" 
            class="search-input" 
            placeholder="Search by rule name, criterion, or severity..."
            aria-label="Search accessibility rules"
            aria-describedby="search-results-count">
        </div>
          <div id="search-results-count" class="search-results" aria-live="polite"></div>
        </div>
        
        <div class="setting-group">
        ${categories
        .map((category) => `
          <div class="category" data-category="${category}" role="region" aria-labelledby="category-${category.replace(/\s+/g, "-")}">
            <h3 id="category-${category.replace(/\s+/g, "-")}">${category}</h3>
            ${allRules
        .filter((rule) => diagnosticsMessages_1.diagnosticsMessages[rule].category ===
        category)
        .map((rule) => {
        const ruleInfo = diagnosticsMessages_1.diagnosticsMessages[rule];
        const isEnabled = enabledRules.includes(rule);
        const sevNorm = ruleInfo.severity.toLowerCase() === "error"
            ? "error"
            : ruleInfo.severity.toLowerCase() === "warning"
                ? "warning"
                : "info";
        return ('<div class="rule-item" data-severity="' +
            sevNorm +
            '">' +
            "<label>" +
            '<div class="toggle-switch">' +
            '<input type="checkbox" value="' +
            rule +
            '" ' +
            (isEnabled ? "checked" : "") +
            ' aria-label="' +
            ruleInfo.message +
            " - " +
            ruleInfo.severity +
            " - " +
            ruleInfo.criterion +
            '"' +
            ' id="rule-' +
            rule +
            '">' +
            '<span class="toggle-slider" aria-hidden="true"></span>' +
            "</div>" +
            '<div class="rule-info">' +
            '<div class="rule-name">' +
            ruleInfo.message +
            "</div>" +
            '<div class="rule-details">' +
            '<span class="severity-badge severity-' +
            ruleInfo.severity +
            '">' +
            ruleInfo.severity +
            "</span> " +
            ruleInfo.criterion +
            "</div></div></label></div>");
    })
        .join("")}
          </div>
        `)
        .join("")}
        </div>

        <div class="button-group" role="group" aria-label="Settings Actions">
          <button class="btn-save" onclick="saveSettings()">Save Settings</button>
          <button class="secondary" onclick="selectAll()">Select All</button>
          <button class="secondary" onclick="deselectAll()">Deselect All</button>
          <button class="secondary" onclick="resetToDefaults()">Reset to Defaults</button>
        </div>
      </section>

      <!-- ── Checked Files section ── -->
      <section class="settings-section" aria-labelledby="files-section-title">
        <p class="section-title" id="files-section-title">File Scope</p>
      <div class="checked-files-card" role="region" aria-labelledby="cf-card-title">
        <div class="checked-files-card-header">
          <span class="cf-header-icon">${ICONS.search}</span>
          <div class="cf-title-group">
            <span class="cf-title" id="cf-card-title">Files Being Analysed</span>
            <span class="cf-subtitle">Add or remove files to scope your accessibility checks</span>
          </div>
          <span class="cf-count" id="cf-count" aria-live="polite">${checkedFiles.length > 0
        ? checkedFiles.length +
            " file" +
            (checkedFiles.length === 1 ? "" : "s")
        : "all files"}</span>
        </div>
        <div class="checked-files-card-body" id="cf-body">
          ${checkedFiles.length === 0
        ? '<p class="cf-empty-state">No files specified - all supported files in the workspace will be checked.</p>'
        : checkedFiles
            .map((f) => {
            const parts = f.replace(/\\/g, "/").split("/");
            const filename = parts.pop() || f;
            const dir = parts.length > 0 ? parts.join("/") + "/" : "";
            const dotIdx = filename.lastIndexOf(".");
            const basename = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
            const ext = dotIdx > 0
                ? filename.slice(dotIdx + 1).toUpperCase()
                : "";
            return ('<div class="cf-file-row">' +
                '<span class="cf-file-icon">${ICONS.file}</span>' +
                (dir
                    ? '<span class="cf-file-dir">' + dir + "</span>"
                    : "") +
                '<span class="cf-file-name">' +
                basename +
                "</span>" +
                (ext
                    ? '<span class="cf-file-ext">' + ext + "</span>"
                    : "") +
                "</div>");
        })
            .join("")}
        </div>
        <div class="checked-files-card-footer">
          <input
            id="cf-add-input"
            class="cf-add-input"
            type="text"
            placeholder="e.g. a11y-test-app/app/components/CardGrid.tsx"
            aria-label="Add a file path to analyse"
          />
          <button class="cf-add-btn" id="cf-add-btn" type="button">
            ${ICONS.add}
            Add File
          </button>
        </div>
      </div>
      </section>

      <script>
        const FILE_ICON   = ${JSON.stringify(ICONS.file)};
        const CLOSE_ICON  = ${JSON.stringify(ICONS.close)};

        const searchInput        = document.getElementById('rule-search');
        const searchResultsCount = document.getElementById('search-results-count');
        let currentSevFilter  = 'all';
        let currentSearchTerm = '';

        function performSearch() {
          const searchTerm = searchInput.value.toLowerCase().trim();
          currentSearchTerm = searchTerm;
          const categories = document.querySelectorAll('.category');
          let visibleRuleCount = 0;
          
          categories.forEach(category => {
            const rules = category.querySelectorAll('.rule-item');
            let categoryHasVisibleRules = false;
            
            rules.forEach(rule => {
              const ruleSev   = (rule.dataset.severity || '').toLowerCase();
              const sevMatch  = currentSevFilter === 'all' || ruleSev === currentSevFilter;

              const ruleName  = rule.querySelector('.rule-name').textContent.toLowerCase();
              const ruleDetails = rule.querySelector('.rule-details').textContent.toLowerCase();
              const checkbox  = rule.querySelector('input[type="checkbox"]');
              const ariaLabel = checkbox.getAttribute('aria-label').toLowerCase();
              const textMatch = !searchTerm
                  || ruleName.includes(searchTerm)
                  || ruleDetails.includes(searchTerm)
                  || ariaLabel.includes(searchTerm);

              const matches = sevMatch && textMatch;

              if (matches) {
                rule.classList.remove('hidden');
                categoryHasVisibleRules = true;
                visibleRuleCount++;
                if (searchTerm) highlightText(rule, searchTerm);
                else clearHighlights(rule);
              } else {
                rule.classList.add('hidden');
                clearHighlights(rule);
              }
            });
            
            category.classList.toggle('hidden', !categoryHasVisibleRules);
          });
          
          if (!searchTerm && currentSevFilter === 'all') {
            searchResultsCount.textContent = '';
          } else if (visibleRuleCount === 0) {
            searchResultsCount.textContent = 'No rules found matching your filter';
            searchResultsCount.style.color = 'var(--vscode-errorForeground)';
          } else {
            searchResultsCount.textContent = visibleRuleCount + ' rule' + (visibleRuleCount === 1 ? '' : 's') + ' found';
            searchResultsCount.style.color = 'var(--vscode-descriptionForeground)';
          }
        }

        function clearHighlights(element) {
          element.querySelectorAll('.search-highlight').forEach(el => {
            el.outerHTML = el.textContent;
          });
        }
        
        function highlightText(element, searchTerm) {
          clearHighlights(element);
          const ruleName = element.querySelector('.rule-name');
          if (ruleName) {
            const text = ruleName.textContent;
            const idx  = text.toLowerCase().indexOf(searchTerm);
            if (idx !== -1) {
              ruleName.innerHTML = text.substring(0, idx)
                + '<span class="search-highlight">' + text.substring(idx, idx + searchTerm.length) + '</span>'
                + text.substring(idx + searchTerm.length);
            }
          }
          const ruleDetails = element.querySelector('.rule-details');
          if (ruleDetails) {
            Array.from(ruleDetails.childNodes).filter(n => n.nodeType === Node.TEXT_NODE).forEach(node => {
              const text = node.textContent;
              const idx  = text.toLowerCase().indexOf(searchTerm);
              if (idx !== -1) {
                const span = document.createElement('span');
                span.innerHTML = text.substring(0, idx)
                  + '<span class="search-highlight">' + text.substring(idx, idx + searchTerm.length) + '</span>'
                  + text.substring(idx + searchTerm.length);
                node.parentNode.replaceChild(span, node);
              }
            });
          }
        }
        
        searchInput.addEventListener('input',  performSearch);
        searchInput.addEventListener('search', performSearch);
        searchInput.addEventListener('keydown', e => {
          if (e.key === 'Escape') { searchInput.value = ''; performSearch(); searchInput.blur(); }
        });
        
        const vscode = acquireVsCodeApi();

        let cfFiles = ${JSON.stringify(checkedFiles)};

        function cfRender() {
          const body  = document.getElementById('cf-body');
          const count = document.getElementById('cf-count');
          count.textContent = cfFiles.length > 0
            ? cfFiles.length + ' file' + (cfFiles.length === 1 ? '' : 's')
            : 'all files';

          if (cfFiles.length === 0) {
            body.innerHTML = '<p class="cf-empty-state">No files specified - all supported files in the workspace will be checked.</p>';
            return;
          }

          body.innerHTML = cfFiles.map(function(f, i) {
            var parts    = f.replace(/\\\\/g, '/').split('/');
            var filename = parts.pop() || f;
            var dir      = parts.length > 0 ? parts.join('/') + '/' : '';
            var dotIdx   = filename.lastIndexOf('.');
            var basename = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
            var ext      = dotIdx > 0 ? filename.slice(dotIdx + 1).toUpperCase() : '';
            return '<div class="cf-file-row">' +
              '<span class="cf-file-icon">' + FILE_ICON + '</span>' +
              (dir ? '<span class="cf-file-dir">' + dir + '</span>' : '') +
              '<span class="cf-file-name">' + basename + '</span>' +
              (ext ? '<span class="cf-file-ext">' + ext + '</span>' : '') +
              '<button class="cf-remove-btn" type="button" onclick="cfRemove(' + i + ')" aria-label="Remove ' + filename + '">' +
                CLOSE_ICON +
              '</button>' +
            '</div>';
          }).join('');
        }

        function cfAdd() {
          var input = document.getElementById('cf-add-input');
          var val   = input.value.trim().replace(/\\\\/g, '/');
          if (!val) { input.focus(); return; }
          if (cfFiles.indexOf(val) !== -1) { input.select(); return; }
          cfFiles.push(val);
          input.value = '';
          cfRender();
          saveSettings();
          input.focus();
        }

        function cfRemove(index) {
          cfFiles.splice(index, 1);
          cfRender();
          saveSettings();
        }

        document.getElementById('cf-add-btn').addEventListener('click', cfAdd);
        document.getElementById('cf-add-input').addEventListener('keydown', function(e) {
          if (e.key === 'Enter') { e.preventDefault(); cfAdd(); }
        });

        cfRender();
        
        function updateStats() {
          const checkboxes   = document.querySelectorAll('input[type="checkbox"]');
          const enabledCount = Array.from(checkboxes).filter(cb => cb.checked).length;
          document.getElementById('enabled-count').textContent  = enabledCount;
          document.getElementById('disabled-count').textContent = checkboxes.length - enabledCount;
        }
        
        document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
          cb.addEventListener('change', updateStats);
          cb.addEventListener('keydown', e => {
            if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cb.checked = !cb.checked; cb.dispatchEvent(new Event('change')); }
          });
        });
        
        document.addEventListener('keydown', e => {
          const visibleCheckboxes = Array.from(document.querySelectorAll('.rule-item:not(.hidden) input[type="checkbox"]'));
          const currentIndex = visibleCheckboxes.indexOf(document.activeElement);
          if (currentIndex === -1) return;
          let next = currentIndex;
          if (e.key === 'ArrowDown') { e.preventDefault(); next = (currentIndex + 1) % visibleCheckboxes.length; }
          else if (e.key === 'ArrowUp') { e.preventDefault(); next = (currentIndex - 1 + visibleCheckboxes.length) % visibleCheckboxes.length; }
          if (next !== currentIndex) visibleCheckboxes[next].focus();
        });
        
        function saveSettings() {
          // Collect ALL checkboxes regardless of current search/filter visibility
          // so that rules hidden by the search bar are not accidentally removed
          const enabledRules = Array.from(document.querySelectorAll('input[type="checkbox"]'))
            .filter(cb => cb.checked).map(cb => cb.value);
          vscode.postMessage({ command: 'updateSettings', enabledRules, checkedFiles: cfFiles });
        }
      
        function selectAll() {
          const targets = Array.from(document.querySelectorAll('.rule-item:not(.hidden) input[type="checkbox"]'));
          (targets.length ? targets : Array.from(document.querySelectorAll('input[type="checkbox"]')))
            .forEach(cb => cb.checked = true);
          updateStats();
          saveSettings();
        }
        function deselectAll() {
          const targets = Array.from(document.querySelectorAll('.rule-item:not(.hidden) input[type="checkbox"]'));
          (targets.length ? targets : Array.from(document.querySelectorAll('input[type="checkbox"]')))
            .forEach(cb => cb.checked = false);
          updateStats();
          saveSettings();
        }
        function resetToDefaults() {
          const defaultRules = ${JSON.stringify(config.inspect("enabledRules")?.defaultValue || [])};
          document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = defaultRules.includes(cb.value);
          });
          updateStats();
          saveSettings();
        }
      </script>
    </body>
    </html>
  `;
}
