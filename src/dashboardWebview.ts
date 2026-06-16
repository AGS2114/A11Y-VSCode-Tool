/**
 * Dashboard Webview - Accessibility Assistant
 *
 * Purpose:
 * Generates the full HTML string for the live statistics dashboard panel
 * (`a11y.showStatistics`). The panel renders a WCAG compliance score ring,
 * severity KPI cards, a stacked-bar distribution chart, a top-issues list,
 * and a searchable/filterable/sortable table of all issues by type.
 *
 * All markup, styles, and client-side JavaScript are returned as a single
 * self-contained string so that VS Code's webview sandbox can render it
 * without any external network requests. The panel receives live updates via
 * `postMessage` calls from `extension.tsx` (command `"update"`) whenever the
 * DiagnosticCollection changes.
 *
 * The dashboard is intentionally accessible - it includes a skip link, all
 * interactive elements are keyboard-focusable, live regions announce count
 * changes, and the score/distribution visuals have appropriate ARIA labels.
 */

import {
  diagnosticsMessages,
  DiagnosticMessageKey,
} from "./diagnosticsMessages";
import { getA11yStatistics } from "./allyChecker";

/** Convenience alias for the return type of `getA11yStatistics`. */
export type DashboardStats = ReturnType<typeof getA11yStatistics>;

/**
 * Counters that accumulate across the current VS Code session.
 * Passed into `generateStatisticsHTML` and pushed via `postMessage` updates
 * so the dashboard can show how many issues have been fixed this session.
 */
export interface SessionStats {
  /** Total number of diagnostics found across all checks since activation. */
  totalIssuesFound: number;
  /** Number of issues that have been auto-fixed since activation. */
  totalIssuesFixed: number;
  /** Number of distinct files that have been checked at least once. */
  filesChecked: number;
  /** Total number of `checkFile` invocations since activation. */
  checksRun: number;
}

/**
 * Builds and returns the complete HTML document for the statistics dashboard.
 *
 * Called once when the panel is first opened to produce the initial HTML, and
 * then kept live via `postMessage` updates rather than full regeneration.
 * Embeds the initial statistics snapshot directly into the HTML so the panel
 * is populated immediately on load without waiting for a message.
 *
 * The WCAG compliance score is computed by applying a weighted penalty per
 * issue (errors ×10, warnings ×3, info ×1) subtracted from 100, clamped to
 * [0, 100]. Grades A–F are assigned at 90/75/55/35 thresholds.
 *
 * @param stats        Aggregated diagnostic statistics from `getA11yStatistics`.
 * @param sessionStats Session-lifetime counters to display in the KPI cards.
 * @returns            A self-contained HTML string ready for assignment to
 *                     `webviewPanel.webview.html`.
 */
export function generateStatisticsHTML(
  stats: ReturnType<typeof getA11yStatistics>,
  sessionStats: SessionStats,
): string {
  const errors =
    (stats.bySeverity as Record<string, number>)["Error"] ||
    (stats.bySeverity as Record<string, number>)["error"] ||
    0;
  const warnings =
    (stats.bySeverity as Record<string, number>)["Warning"] ||
    (stats.bySeverity as Record<string, number>)["warning"] ||
    0;
  const infos =
    (stats.bySeverity as Record<string, number>)["Information"] ||
    (stats.bySeverity as Record<string, number>)["information"] ||
    (stats.bySeverity as Record<string, number>)["info"] ||
    0;
  const total = stats.total;

  // WCAG compliance score - weighted penalty per severity
  const penaltyScore = errors * 10 + warnings * 3 + infos * 1;
  const rawScore = Math.max(0, 100 - Math.min(penaltyScore, 100));
  const scoreGrade =
    rawScore >= 90
      ? "A"
      : rawScore >= 75
        ? "B"
        : rawScore >= 55
          ? "C"
          : rawScore >= 35
            ? "D"
            : "F";
  const scoreColor =
    rawScore >= 90
      ? "#4ade80"
      : rawScore >= 75
        ? "#a3e635"
        : rawScore >= 55
          ? "#facc15"
          : rawScore >= 35
            ? "#fb923c"
            : "#f87171";

  const topIssues = Object.entries(stats.byType as Record<string, number>)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);
  const maxTopCount = topIssues.length > 0 ? topIssues[0][1] : 1;

  const tableRows = Object.entries(stats.byType as Record<string, number>)
    .sort(([, a], [, b]) => b - a)
    .map(([type, count]) => {
      const msgKey = (
        Object.keys(diagnosticsMessages) as DiagnosticMessageKey[]
      ).find((k) => diagnosticsMessages[k].message === type || k === type);
      const rawSeverity = msgKey
        ? diagnosticsMessages[msgKey].severity.toLowerCase()
        : "warning";
      // Normalise "info" → "information" to match the filter pill data-sev values
      const severity = rawSeverity === "info" ? "information" : rawSeverity;
      const displayType = msgKey ? diagnosticsMessages[msgKey].criterion : type;
      return { type, displayType, count, severity };
    });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Accessibility Dashboard</title>
    <style>
        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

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
            background: var(--vscode-editor-background);
            color: var(--vscode-foreground);
            padding: 0 30px 60px;
            max-width: 860px;
            line-height: 1.6;
            font-size: 13px;
        }

        /* ── Header - matches settings page ── */
        .header {
            padding: 28px 0 20px;
            border-bottom: 1px solid var(--vscode-panel-border);
            margin-bottom: 28px;
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 12px;
        }
        .header h1 {
            font-size: 1.4em;
            font-weight: 600;
            letter-spacing: -0.01em;
            margin: 0 0 4px 0;
        }
        .header .description {
            color: var(--vscode-descriptionForeground);
            font-size: 0.88em;
            margin: 0;
        }
        .live-indicator {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            font-size: 0.82em;
            color: var(--vscode-descriptionForeground);
            background: var(--vscode-editor-inactiveSelectionBackground);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 20px;
            padding: 5px 12px;
            flex-shrink: 0;
        }
        .pulse {
            width: 7px; height: 7px;
            background: #4ade80;
            border-radius: 50%;
            animation: pulse 2s ease-in-out infinite;
        }
        @keyframes pulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50%       { opacity: 0.4; transform: scale(1.3); }
        }

        /* ── Section titles - identical to settings ── */
        .section-title {
            font-size: 0.8em;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--vscode-descriptionForeground);
            margin: 0 0 12px 0;
            padding-bottom: 8px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        .settings-section { margin-bottom: 32px; }

        /* ── Overview card - score ring + KPIs in one card ── */
        .overview-card {
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
        }
        .overview-card-header {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 11px 16px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        .overview-card-header .oc-title {
            font-size: 0.95em;
            font-weight: 700;
        }
        .overview-card-header .oc-subtitle {
            font-size: 0.75em;
            color: var(--vscode-descriptionForeground);
        }
        .overview-card-body {
            display: grid;
            grid-template-columns: auto 1fr;
            gap: 0;
        }

        /* Score ring panel */
        .score-panel {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 24px 28px;
            border-right: 1px solid var(--vscode-panel-border);
            gap: 10px;
            min-width: 150px;
        }
        .score-ring {
            position: relative;
            width: 90px; height: 90px;
        }
        .score-ring svg { transform: rotate(-90deg); }
        .score-ring-track { fill: none; stroke: var(--vscode-panel-border); stroke-width: 8; }
        .score-ring-fill {
            fill: none; stroke-width: 8; stroke-linecap: round;
            transition: stroke-dashoffset 1s ease;
        }
        .score-value {
            position: absolute; inset: 0;
            display: flex; flex-direction: column;
            align-items: center; justify-content: center;
            font-size: 1.6em; font-weight: 800; line-height: 1;
        }
        .score-grade-label { font-size: 0.65em; font-weight: 600; margin-top: 2px; }
        .score-label {
            font-size: 0.78em; font-weight: 600;
            color: var(--vscode-descriptionForeground); text-align: center;
        }

        /* KPI grid panel */
        .kpi-panel { padding: 16px; display: flex; flex-direction: column; gap: 10px; justify-content: center; }
        .kpi-grid  { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
        .kpi-card {
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-left: 3px solid var(--vscode-panel-border);
            border-radius: 6px;
            padding: 10px 14px;
            display: flex; flex-direction: column; gap: 3px;
            cursor: pointer;
            transition: border-color 0.15s, background 0.15s;
        }
        .kpi-card:hover { background: var(--vscode-list-hoverBackground); border-color: var(--vscode-focusBorder); }
        .kpi-card:focus { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }
        .kpi-card.active-filter { box-shadow: 0 0 0 2px var(--vscode-focusBorder); }
        .kpi-card.error-card   { border-left-color: #f87171; }
        .kpi-card.warning-card { border-left-color: #fb923c; }
        .kpi-card.info-card    { border-left-color: #60a5fa; }
        .kpi-card.fixed-card   { border-left-color: #4ade80; }
        .kpi-number { font-size: 1.7em; font-weight: 800; line-height: 1; }
        .kpi-label  { font-size: 0.75em; color: var(--vscode-descriptionForeground); }
        .kpi-card.error-card   .kpi-number { color: #f87171; }
        .kpi-card.warning-card .kpi-number { color: #fb923c; }
        .kpi-card.info-card    .kpi-number { color: #60a5fa; }
        .kpi-card.fixed-card   .kpi-number { color: #4ade80; }

        /* ── Severity breakdown card ── */
        .severity-card {
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
        }
        .severity-card-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 11px 16px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        .severity-card-header .sc-title { font-size: 0.95em; font-weight: 700; }
        .severity-card-header .sc-total {
            font-size: 0.75em; font-weight: 700;
            background: var(--vscode-textLink-foreground);
            color: var(--vscode-editor-background);
            border-radius: 10px; padding: 2px 9px;
        }
        .severity-card-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
        .severity-bar-track {
            height: 12px;
            background: var(--vscode-panel-border);
            border-radius: 6px; overflow: hidden; display: flex;
        }
        .severity-bar-segment { height: 100%; transition: width 0.8s ease; }
        .seg-error   { background: #f87171; }
        .seg-warning { background: #fb923c; }
        .seg-info    { background: #60a5fa; }
        .severity-legend { display: flex; gap: 16px; flex-wrap: wrap; }
        .legend-item {
            display: flex; align-items: center; gap: 6px;
            font-size: 0.8em; color: var(--vscode-descriptionForeground);
        }
        .legend-dot { width: 9px; height: 9px; border-radius: 50%; }

        /* ── Top issues card ── */
        .top-issues-card {
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
        }
        .top-issues-card-header {
            display: flex; align-items: center; gap: 10px;
            padding: 11px 16px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        .top-issues-card-header .ti-title { font-size: 0.95em; font-weight: 700; }
        .top-issues-card-header .ti-subtitle { font-size: 0.75em; color: var(--vscode-descriptionForeground); }
        .top-issues-card-body { padding: 8px 0; }
        .top-issue-row {
            display: flex; flex-direction: column; gap: 4px;
            padding: 8px 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
            transition: background 0.15s;
        }
        .top-issue-row:last-child { border-bottom: none; }
        .top-issue-row:hover { background: var(--vscode-list-hoverBackground); }
        .top-issue-meta { display: flex; justify-content: space-between; align-items: center; font-size: 0.82em; }
        .top-issue-name {
            font-family: var(--vscode-editor-font-family, monospace);
            color: var(--vscode-textLink-foreground);
        }
        .top-issue-count {
            font-weight: 700; font-size: 0.88em;
            background: var(--vscode-textLink-foreground);
            color: var(--vscode-editor-background);
            padding: 1px 8px; border-radius: 10px;
        }
        .top-issue-bar-track { height: 5px; background: var(--vscode-panel-border); border-radius: 3px; overflow: hidden; }
        .top-issue-bar-fill  { height: 100%; background: var(--vscode-textLink-foreground); border-radius: 3px; opacity: 0.6; }

        /* ── Issues table card ── */
        .issues-card {
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
        }
        .issues-card-header {
            display: flex; align-items: center; justify-content: space-between;
            padding: 11px 16px;
            background: var(--vscode-editor-inactiveSelectionBackground);
            border-bottom: 1px solid var(--vscode-panel-border);
            flex-wrap: wrap; gap: 8px;
        }
        .issues-card-header .ic-title { font-size: 0.95em; font-weight: 700; }
        .issues-card-controls {
            display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
            padding: 10px 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
            background: var(--vscode-editor-background);
        }
        .table-search {
            flex: 1; min-width: 160px;
            padding: 7px 10px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border, var(--vscode-panel-border));
            border-radius: 4px;
            font-family: var(--vscode-font-family); font-size: 0.82em;
        }
        .table-search:focus { outline: none; border-color: var(--vscode-focusBorder); box-shadow: 0 0 0 2px rgba(14,99,156,0.15); }
        .table-search::placeholder { color: var(--vscode-input-placeholderForeground); font-style: italic; }

        /* Filter pills - identical style to settings sev-pills */
        .filter-pills { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
        .filter-pill {
            padding: 6px 12px; border-radius: 12px;
            border: 1px solid var(--vscode-panel-border);
            background: var(--vscode-editor-background);
            color: var(--vscode-foreground);
            font-size: 0.82em; font-weight: 500; cursor: pointer;
            transition: all 0.15s ease; font-family: var(--vscode-font-family);
        }
        .filter-pill:hover { border-color: var(--vscode-focusBorder); }
        .filter-pill:focus { outline: 2px solid var(--vscode-focusBorder); outline-offset: 1px; }
        .filter-pill.active { border-color: transparent; color: #fff; }
        .filter-pill[data-sev="all"].active         { background: var(--vscode-button-background); }
        .filter-pill[data-sev="error"].active       { background: #f87171; }
        .filter-pill[data-sev="warning"].active     { background: #fb923c; }
        .filter-pill[data-sev="information"].active { background: #60a5fa; }
        .filter-result-count {
            font-size: 0.78em; color: var(--vscode-descriptionForeground);
            margin-left: auto; white-space: nowrap;
        }

        table { width: 100%; border-collapse: collapse; font-size: 0.88em; }
        th, td { padding: 9px 16px; text-align: left; border-bottom: 1px solid var(--vscode-panel-border); }
        th {
            background: var(--vscode-editor-background);
            font-weight: 600; font-size: 0.82em;
            text-transform: uppercase; letter-spacing: 0.05em;
            color: var(--vscode-descriptionForeground);
            cursor: pointer; user-select: none; white-space: nowrap;
        }
        th:hover { color: var(--vscode-foreground); }
        th .sort-arrow { opacity: 0.4; margin-left: 4px; font-size: 0.8em; }
        th.sorted .sort-arrow { opacity: 1; }
        tr:last-child td { border-bottom: none; }
        tr:hover td { background: var(--vscode-list-hoverBackground); }
        .row-hidden { display: none; }

        .sev-badge {
            display: inline-block; padding: 2px 8px; border-radius: 3px;
            font-size: 0.75em; font-weight: 600; text-transform: uppercase;
        }
        .sev-badge.error       { background: rgba(248,113,113,0.2); color: #f87171; }
        .sev-badge.warning     { background: rgba(251,146,60,0.2);  color: #fb923c; }
        .sev-badge.information { background: rgba(96,165,250,0.2);  color: #60a5fa; }

        /* ── Empty state ── */
        .empty-state {
            text-align: center; padding: 50px 20px;
            color: var(--vscode-descriptionForeground);
        }
        .empty-state strong { font-size: 1.05em; color: var(--vscode-foreground); }

        /* ── Animations ── */
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(6px); }
            to   { opacity: 1; transform: translateY(0); }
        }
        .animate-in { animation: fadeIn 0.4s ease both; }
    </style>
</head>
<body>
    <a href="#main-content" class="skip-link">Skip to main content</a>

    <div class="header">
        <div>
            <h1>Accessibility Dashboard</h1>
            <p class="description" id="last-updated">Last checked: just now</p>
            <p class="description" id="stats-dashboard-description">Real-time WCAG compliance overview across all analysed files</p>
        </div>
        <div class="live-indicator" aria-live="polite">
            <span class="pulse" aria-hidden="true"></span>
            <span>Live</span>
        </div>
    </div>

    <main id="main-content">

        <!-- ── Overview ── -->
        <section class="settings-section animate-in" aria-labelledby="overview-title">
            <p class="section-title" id="overview-title">Overview</p>
            <div class="overview-card" role="region" aria-label="Compliance score and issue counts">
                <div class="overview-card-header">
                    <div>
                        <div class="oc-title">WCAG Compliance Score</div>
                        <div class="oc-subtitle">Weighted penalty: errors ×10, warnings ×3, info ×1</div>
                    </div>
                </div>
                <div class="overview-card-body">
                    <div class="score-panel" role="region" aria-label="Compliance score: ${rawScore}, grade ${scoreGrade}">
                        <div class="score-ring" aria-hidden="true">
                            <svg width="90" height="90" viewBox="0 0 90 90">
                                <circle class="score-ring-track" cx="45" cy="45" r="37"/>
                                <circle class="score-ring-fill" id="score-ring-fill"
                                    cx="45" cy="45" r="37"
                                    stroke="${scoreColor}"
                                    stroke-dasharray="${2 * Math.PI * 37}"
                                    stroke-dashoffset="${2 * Math.PI * 37 * (1 - rawScore / 100)}"/>
                            </svg>
                            <div class="score-value" style="color:${scoreColor}">
                                <span id="score-number">${rawScore}</span>
                                <span class="score-grade-label" id="score-grade">${scoreGrade}</span>
                            </div>
                        </div>
                        <div class="score-label">Compliance<br>Score</div>
                    </div>
                    <div class="kpi-panel">
                        <div class="kpi-grid">
                            <div class="kpi-card error-card" role="button" tabindex="0"
                                 aria-label="Filter by errors" data-filter-sev="error">
                                <span class="kpi-number" id="error-count" aria-live="polite">${errors}</span>
                                <span class="kpi-label">Errors</span>
                            </div>
                            <div class="kpi-card warning-card" role="button" tabindex="0"
                                 aria-label="Filter by warnings" data-filter-sev="warning">
                                <span class="kpi-number" id="warning-count" aria-live="polite">${warnings}</span>
                                <span class="kpi-label">Warnings</span>
                            </div>
                            <div class="kpi-card info-card" role="button" tabindex="0"
                                 aria-label="Filter by info" data-filter-sev="information">
                                <span class="kpi-number" id="info-count" aria-live="polite">${infos}</span>
                                <span class="kpi-label">Info</span>
                            </div>
                            <div class="kpi-card fixed-card" role="region" aria-label="Issues fixed this session">
                                <span class="kpi-number" id="issues-fixed" aria-live="polite">${sessionStats.totalIssuesFixed}</span>
                                <span class="kpi-label">Fixed</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- ── Severity Breakdown ── -->
        <section class="settings-section animate-in" aria-labelledby="severity-title">
            <p class="section-title" id="severity-title">Severity Breakdown</p>
            <div class="severity-card" role="region" aria-label="Severity breakdown">
                <div class="severity-card-header">
                    <span class="sc-title">Issue Distribution</span>
                    <span class="sc-total" id="total-issues" aria-live="polite">${total} total</span>
                </div>
                <div class="severity-card-body">
                    <div class="severity-bar-track" role="img" aria-label="Stacked bar: ${errors} errors, ${warnings} warnings, ${infos} info">
                        <div class="severity-bar-segment seg-error"   id="seg-error"   style="width:${total > 0 ? ((errors / total) * 100).toFixed(1) : 0}%"></div>
                        <div class="severity-bar-segment seg-warning" id="seg-warning" style="width:${total > 0 ? ((warnings / total) * 100).toFixed(1) : 0}%"></div>
                        <div class="severity-bar-segment seg-info"    id="seg-info"    style="width:${total > 0 ? ((infos / total) * 100).toFixed(1) : 0}%"></div>
                    </div>
                    <div class="severity-legend" aria-hidden="true">
                        <div class="legend-item"><div class="legend-dot" style="background:#f87171"></div> Errors</div>
                        <div class="legend-item"><div class="legend-dot" style="background:#fb923c"></div> Warnings</div>
                        <div class="legend-item"><div class="legend-dot" style="background:#60a5fa"></div> Info</div>
                    </div>
                </div>
            </div>
        </section>

        <!-- ── Top Issues ── -->
        ${
          topIssues.length > 0
            ? `
        <section class="settings-section animate-in" aria-labelledby="top-issues-title">
            <p class="section-title" id="top-issues-title">Top Issues</p>
            <div class="top-issues-card" role="region" aria-label="Top 5 most common issues">
                <div class="top-issues-card-header">
                    <div>
                        <div class="ti-title">Most Frequent Issues</div>
                        <div class="ti-subtitle">Top 5 by occurrence count</div>
                    </div>
                </div>
                <div class="top-issues-card-body" id="top-issues-list" role="list">
                    ${topIssues
                      .map(([type, count]) => {
                        const msgKey = (
                          Object.keys(
                            diagnosticsMessages,
                          ) as DiagnosticMessageKey[]
                        ).find((k) => k === type);
                        const displayName = msgKey
                          ? diagnosticsMessages[msgKey].criterion
                          : type;
                        return `
                    <div class="top-issue-row" role="listitem">
                        <div class="top-issue-meta">
                            <span class="top-issue-name">${displayName}</span>
                            <span class="top-issue-count">${count}</span>
                        </div>
                        <div class="top-issue-bar-track">
                            <div class="top-issue-bar-fill" style="width:${((count / maxTopCount) * 100).toFixed(1)}%"></div>
                        </div>
                    </div>`;
                      })
                      .join("")}
                </div>
            </div>
        </section>
        `
            : ""
        }

        <!-- ── All Issues ── -->
        <section class="settings-section animate-in" id="issues-section" aria-labelledby="all-issues-title">
            <p class="section-title" id="all-issues-title">All Issues by Type</p>
            ${
              total === 0
                ? `
            <div class="empty-state" role="status" aria-live="polite">
                <strong>No accessibility issues found!</strong>
                <p style="margin-top:8px;font-size:0.9em">Everything looks great. Keep it up!</p>
            </div>
            `
                : `
            <div class="issues-card">
                <div class="issues-card-header">
                    <span class="ic-title">Issue Breakdown</span>
                    <span class="filter-result-count" id="filter-result-count" aria-live="polite"></span>
                </div>
                <div class="issues-card-controls">
                    <input type="search" class="table-search" id="table-search"
                           placeholder="Filter issues…" aria-label="Filter issues table">
                    <div class="filter-pills" role="group" aria-label="Filter by severity">
                        <button class="filter-pill active" data-sev="all"         aria-pressed="true">All</button>
                        <button class="filter-pill"        data-sev="error"       aria-pressed="false">Errors</button>
                        <button class="filter-pill"        data-sev="warning"     aria-pressed="false">Warnings</button>
                        <button class="filter-pill"        data-sev="information" aria-pressed="false">Info</button>
                    </div>
                </div>
                <table role="table" aria-label="All accessibility issues by type">
                    <thead>
                        <tr>
                            <th scope="col" data-col="type">Issue Type <span class="sort-arrow">↕</span></th>
                            <th scope="col" data-col="severity">Severity <span class="sort-arrow">↕</span></th>
                            <th scope="col" data-col="count" class="sorted">Count <span class="sort-arrow">↓</span></th>
                        </tr>
                    </thead>
                    <tbody id="issues-tbody">
                        ${tableRows
                          .map(({ type, displayType, count, severity }) => {
                            const sevLabel =
                              severity === "information"
                                ? "Info"
                                : severity.charAt(0).toUpperCase() +
                                  severity.slice(1);
                            return `
                        <tr data-type="${type.toLowerCase()}" data-severity="${severity}">
                            <td>${displayType}</td>
                            <td><span class="sev-badge ${severity}">${sevLabel}</span></td>
                            <td style="font-weight:700">${count}</td>
                        </tr>`;
                          })
                          .join("")}
                    </tbody>
                </table>
                <div id="table-empty" style="display:none;text-align:center;padding:20px;color:var(--vscode-descriptionForeground);font-size:0.88em">
                    No issues match your filter.
                </div>
            </div>
            `
            }
        </section>

    </main>

    <script>
        const vscode = acquireVsCodeApi();

        window.addEventListener('message', event => {
            const { command, stats, sessionStats } = event.data;
            if (command === 'update') updateDashboard(stats, sessionStats);
        });

        function updateDashboard(stats, sessionStats) {
            const errors   = stats.bySeverity['Error']       || stats.bySeverity['error']       || 0;
            const warnings = stats.bySeverity['Warning']     || stats.bySeverity['warning']     || 0;
            const infos    = stats.bySeverity['Information'] || stats.bySeverity['information'] || stats.bySeverity['info'] || 0;
            const total    = stats.total;

            setNumber('error-count',   errors);
            setNumber('warning-count', warnings);
            setNumber('info-count',    infos);
            setNumber('issues-fixed',  sessionStats.totalIssuesFixed);
            document.getElementById('total-issues').textContent = total + ' total';

            const penalty  = (errors * 10) + (warnings * 3) + (infos * 1);
            const rawScore = Math.max(0, 100 - Math.min(penalty, 100));
            const grade    = rawScore >= 90 ? 'A' : rawScore >= 75 ? 'B' : rawScore >= 55 ? 'C' : rawScore >= 35 ? 'D' : 'F';
            const color    = rawScore >= 90 ? '#4ade80' : rawScore >= 75 ? '#a3e635' : rawScore >= 55 ? '#facc15' : rawScore >= 35 ? '#fb923c' : '#f87171';
            const circ     = 2 * Math.PI * 37;
            const fill     = document.getElementById('score-ring-fill');
            if (fill) {
                fill.setAttribute('stroke', color);
                fill.setAttribute('stroke-dashoffset', circ * (1 - rawScore / 100));
            }
            setNumber('score-number', rawScore);
            const gradeEl = document.getElementById('score-grade');
            if (gradeEl) { gradeEl.textContent = grade; gradeEl.style.color = color; }

            setWidth('seg-error',   total > 0 ? (errors/total*100)   : 0);
            setWidth('seg-warning', total > 0 ? (warnings/total*100) : 0);
            setWidth('seg-info',    total > 0 ? (infos/total*100)    : 0);

            const ts = document.getElementById('last-updated');
            if (ts) ts.textContent = 'Last checked: ' + new Date().toLocaleTimeString();

            rebuildTable(stats);
            rebuildTopIssues(stats);
        }

        function setNumber(id, val) {
            const el = document.getElementById(id);
            if (el && parseInt(el.textContent) !== val) el.textContent = val;
        }

        function setWidth(id, pct) {
            const el = document.getElementById(id);
            if (el) el.style.width = pct.toFixed(1) + '%';
        }

        const diagSeverityMap = {"missingAlt": "error", "unlabelledInput": "error", "missingRole": "warning", "lowContrast": "warning", "missingLinkText": "error", "emptyButton": "error", "missingTableHeaders": "warning", "invalidAriaAttribute": "warning", "duplicateId": "error", "missingFormLabel": "error", "poorHeadingHierarchy": "warning", "missingLangAttribute": "error", "missingSkipLink": "information", "nonSemanticContainer": "information", "missingMainLandmark": "warning", "multipleMainLandmarks": "error", "listItemOutsideList": "error", "missingNavLandmark": "information", "submitButtonOutsideForm": "warning", "anchorWithoutHref": "warning", "positiveTabindex": "warning", "missingFocusIndicator": "warning", "videoWithoutCaptions": "error", "redundantAriaRole": "information", "missingAriaExpanded": "warning", "missingPageTitle": "error", "emptyHeading": "error", "headingUsedForStyling": "information", "missingAutocomplete": "warning"};
        const diagCriterionMap = {"missingAlt": "WCAG 1.1.1 - Non-text Content", "unlabelledInput": "WCAG 4.1.2 - Name, Role, Value", "missingRole": "WCAG 4.1.2 - Name, Role, Value", "lowContrast": "WCAG 1.4.3 - Contrast (Minimum)", "missingLinkText": "WCAG 2.4.4 - Link Purpose", "emptyButton": "WCAG 4.1.2 - Name, Role, Value", "missingTableHeaders": "WCAG 1.3.1 - Info and Relationships", "invalidAriaAttribute": "WCAG 4.1.2 - Name, Role, Value", "duplicateId": "WCAG 4.1.1 - Parsing", "missingFormLabel": "WCAG 3.3.2 - Labels or Instructions", "poorHeadingHierarchy": "WCAG 1.3.1 - Info and Relationships", "missingLangAttribute": "WCAG 3.1.1 - Language of Page", "missingSkipLink": "WCAG 2.4.1 - Bypass Blocks", "nonSemanticContainer": "WCAG 1.3.1 - Info and Relationships", "missingMainLandmark": "WCAG 2.4.1 - Bypass Blocks", "multipleMainLandmarks": "WCAG 1.3.1 - Info and Relationships", "listItemOutsideList": "WCAG 4.1.1 - Parsing", "missingNavLandmark": "WCAG 1.3.1 - Info and Relationships", "submitButtonOutsideForm": "WCAG 1.3.1 - Info and Relationships", "anchorWithoutHref": "WCAG 4.1.2 - Name, Role, Value", "positiveTabindex": "WCAG 2.4.3 - Focus Order", "missingFocusIndicator": "WCAG 2.4.7 - Focus Visible", "videoWithoutCaptions": "WCAG 1.2.2 - Captions (Prerecorded)", "redundantAriaRole": "ARIA 2.1 - No ARIA is better than Bad ARIA", "missingAriaExpanded": "WCAG 4.1.2 - Name, Role, Value", "missingPageTitle": "WCAG 2.4.2 - Page Titled", "emptyHeading": "WCAG 1.3.1 - Info and Relationships", "headingUsedForStyling": "WCAG 1.3.1 - Info and Relationships", "missingAutocomplete": "WCAG 1.3.5 - Identify Input Purpose"};

        function rebuildTopIssues(stats) {
            const container = document.getElementById('top-issues-list');
            if (!container) return;
            const entries = Object.entries(stats.byType || {}).sort((a,b) => b[1]-a[1]).slice(0,5);
            const max = entries.length > 0 ? entries[0][1] : 1;
            container.innerHTML = entries.map(([type, count]) => \`
                <div class="top-issue-row" role="listitem">
                    <div class="top-issue-meta">
                        <span class="top-issue-name">\${diagCriterionMap[type] || type}</span>
                        <span class="top-issue-count">\${count}</span>
                    </div>
                    <div class="top-issue-bar-track">
                        <div class="top-issue-bar-fill" style="width:\${(count/max*100).toFixed(1)}%"></div>
                    </div>
                </div>
            \`).join('');
        }

        function rebuildTable(stats) {
            const tbody = document.getElementById('issues-tbody');
            if (!tbody) return;
            const rows = Object.entries(stats.byType || {}).sort(([, a], [, b]) => b - a);
            tbody.innerHTML = rows.map(([type, count]) => {
                const key = type;
                const sev = diagSeverityMap[key] || 'warning';
                const displayType = diagCriterionMap[key] || type;
                const sevLabel = sev === 'information' ? 'Info' : sev.charAt(0).toUpperCase() + sev.slice(1);
                return \`
                <tr data-type="\${key.toLowerCase()}" data-severity="\${sev}">
                    <td>\${displayType}</td>
                    <td><span class="sev-badge \${sev}">\${sevLabel}</span></td>
                    <td style="font-weight:700">\${count}</td>
                </tr>\`;
            }).join('');
            applyFilters();
        }

        let currentSearch = '';
        let currentSev    = 'all';
        let sortCol       = 'count';
        let sortDir       = -1;

        document.querySelectorAll('.filter-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                currentSev = pill.dataset.sev;
                document.querySelectorAll('.filter-pill').forEach(p => {
                    p.classList.remove('active');
                    p.setAttribute('aria-pressed', 'false');
                });
                pill.classList.add('active');
                pill.setAttribute('aria-pressed', 'true');

                document.querySelectorAll('.kpi-card[data-filter-sev]').forEach(c => c.classList.remove('active-filter'));
                if (currentSev !== 'all') {
                    const kpi = document.querySelector(\`.kpi-card[data-filter-sev="\${currentSev}"]\`);
                    if (kpi) kpi.classList.add('active-filter');
                }
                applyFilters();
            });
        });

        document.querySelectorAll('.kpi-card[data-filter-sev]').forEach(card => {
            card.addEventListener('click', () => {
                const sev = card.dataset.filterSev;
                currentSev = currentSev === sev ? 'all' : sev;

                document.querySelectorAll('.filter-pill').forEach(p => {
                    const active = p.dataset.sev === currentSev;
                    p.classList.toggle('active', active);
                    p.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                document.querySelectorAll('.kpi-card[data-filter-sev]').forEach(c => c.classList.remove('active-filter'));
                if (currentSev !== 'all') card.classList.add('active-filter');

                applyFilters();
                document.getElementById('issues-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
            card.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
            });
        });

        const tableSearch = document.getElementById('table-search');
        if (tableSearch) {
            tableSearch.addEventListener('input', e => {
                currentSearch = e.target.value.toLowerCase();
                applyFilters();
            });
        }

        function applyFilters() {
            const rows = document.querySelectorAll('#issues-tbody tr');
            let visible = 0;
            rows.forEach(row => {
                const typeMatch = !currentSearch
                    || (row.dataset.type || '').includes(currentSearch)
                    || row.textContent.toLowerCase().includes(currentSearch);
                const sevMatch = currentSev === 'all' || (row.dataset.severity || '') === currentSev;
                const show = typeMatch && sevMatch;
                row.classList.toggle('row-hidden', !show);
                if (show) visible++;
            });

            const emptyMsg = document.getElementById('table-empty');
            if (emptyMsg) emptyMsg.style.display = visible === 0 ? 'block' : 'none';

            const countEl = document.getElementById('filter-result-count');
            if (countEl) {
                countEl.textContent = visible === rows.length
                    ? ''
                    : \`Showing \${visible} of \${rows.length}\`;
            }
        }

        document.querySelectorAll('th[data-col]').forEach(th => {
            th.addEventListener('click', () => {
                const col = th.dataset.col;
                sortDir = sortCol === col ? sortDir * -1 : (col === 'count' ? -1 : 1);
                sortCol = col;

                document.querySelectorAll('th[data-col]').forEach(t => {
                    t.classList.remove('sorted');
                    t.querySelector('.sort-arrow').textContent = '↕';
                });
                th.classList.add('sorted');
                th.querySelector('.sort-arrow').textContent = sortDir === 1 ? '↑' : '↓';

                const tbody = document.getElementById('issues-tbody');
                if (!tbody) return;
                const rows = Array.from(tbody.querySelectorAll('tr'));
                const sevOrder = { error: 0, warning: 1, information: 2 };
                rows.sort((a, b) => {
                    if (col === 'count')    return sortDir * ((parseInt(a.cells[2].textContent) || 0) - (parseInt(b.cells[2].textContent) || 0));
                    if (col === 'severity') return sortDir * ((sevOrder[a.dataset.severity] ?? 1) - (sevOrder[b.dataset.severity] ?? 1));
                    return sortDir * a.cells[0].textContent.localeCompare(b.cells[0].textContent);
                });
                rows.forEach(r => tbody.appendChild(r));
                applyFilters();
            });
        });

        applyFilters();
    </script>
</body>
</html>
  `;
}
