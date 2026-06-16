"use strict";
/**
 * Extension Entry Point - Accessibility Assistant
 *
 * Purpose:
 * The VS Code extension host calls `activate` once when the extension is first
 * used and `deactivate` when the workspace is closed. Everything in this file
 * is concerned with wiring the extension's features into VS Code: registering
 * commands, setting up file watchers, managing the diagnostic collection, and
 * keeping the dashboard and status bar in sync.
 *
 * The actual accessibility logic lives in `allyChecker.tsx` (rule runner) and
 * `autoFixes.tsx` (quick-fix provider). This file owns only the lifecycle and
 * UI integration layer - it calls those modules but does not implement any
 * checking or fixing logic itself.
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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const allyChecker_1 = require("./allyChecker");
const diagnosticsMessages_1 = require("./diagnosticsMessages");
const autoFixes_1 = require("./autoFixes");
const dashboardWebview_1 = require("./dashboardWebview");
const settingsWebview_1 = require("./settingsWebview");
const reportGenerator_1 = require("./reportGenerator");
/** Holds all diagnostics produced by the checker, keyed by file URI. */
let diagnosticsCollection;
/** Decoration type applied to ranges with Error-severity diagnostics. */
let decorationTypeError;
/** Decoration type applied to ranges with Warning-severity diagnostics. */
let decorationTypeWarning;
/** Decoration type applied to ranges with Information-severity diagnostics. */
let decorationTypeInfo;
/** Status bar item showing the current error/warning counts. */
let statusBarItem;
/**
 * Whether the extension is currently active and running checks.
 * Initialised from persisted globalState in activate() so the enabled/disabled
 * state survives VS Code restarts without re-showing the prompt every time.
 */
let isEnabled = false;
/**
 * Guards against registering the CodeActionProvider and HoverProvider more
 * than once. Both providers are stateless and only need to be registered on
 * the first call to enableA11y; subsequent enable/toggle calls must skip
 * re-registration to prevent duplicate entries in the lightbulb quick-fix menu.
 */
let providersRegistered = false;
/**
 * Reference to the live statistics dashboard webview panel.
 * `undefined` when the panel has not been opened or has been closed by the user.
 */
let statisticsPanel;
/**
 * The active file system watcher created by enableA11y. Stored at module scope
 * so it can be disposed when the extension is disabled, preventing it from
 * triggering checkFile while isEnabled is false.
 * `undefined` when the extension is disabled or has never been enabled.
 */
let fileWatcher;
/**
 * Counters that accumulate over the lifetime of the current VS Code session.
 * Displayed in the dashboard to give developers a sense of overall progress.
 */
let sessionStats = {
    totalIssuesFound: 0,
    totalIssuesFixed: 0,
    filesChecked: 0,
    checksRun: 0,
};
/**
 * Pushes a fresh statistics snapshot to the live dashboard webview.
 * Called after every check, fix, or disable operation so the panel always
 * reflects the current state of the DiagnosticCollection without requiring
 * the user to manually refresh.
 *
 * Does nothing if the panel has not been opened yet or has been disposed.
 */
function updateStatisticsPanel() {
    if (statisticsPanel) {
        const allDiagnostics = getAllDiagnostics();
        const stats = (0, allyChecker_1.getA11yStatistics)(allDiagnostics);
        statisticsPanel.webview.postMessage({
            command: "update",
            stats: stats,
            sessionStats: sessionStats,
        });
    }
}
/**
 * VS Code extension activation entry point.
 *
 * Called once by the extension host when any supported file is opened or when
 * one of the extension's commands is first invoked. Responsible for:
 * - Creating the DiagnosticCollection and editor decoration types.
 * - Registering all commands (`a11y.enable`, `a11y.disable`, `a11y.toggle`,
 *   `a11y.checkCurrentFile`, `a11y.checkAllFiles`, `a11y.autoFix`,
 *   `a11y.fixAllInFile`, `a11y.showStatistics`, `a11y.openSettings`,
 *   `a11y.exportReport`, `a11y.toggleVisuals`, `a11y.showQuickPick`).
 * - Restoring the enabled/disabled state from globalState so the extension
 *   remembers its state across VS Code restarts without re-prompting.
 * - Wiring document-change and document-save listeners to keep diagnostics
 *   up to date as the user edits.
 *
 * All registered disposables are pushed to `context.subscriptions` so VS Code
 * can clean them up automatically when the extension is deactivated.
 *
 * @param context The extension context provided by the VS Code host, used to
 *                store subscriptions and access extension-scoped storage.
 */
function activate(context) {
    console.log("Accessibility Assistant extension activated");
    isEnabled = context.globalState.get("a11yEnabled", false);
    diagnosticsCollection = vscode.languages.createDiagnosticCollection("a11y");
    const supportedLangs = ["typescriptreact", "javascriptreact", "html", "css"];
    decorationTypeError = vscode.window.createTextEditorDecorationType({
        backgroundColor: "rgba(255, 0, 0, 0.15)",
        border: "1px solid rgba(255, 0, 0, 0.5)",
        borderRadius: "2px",
        overviewRulerColor: "rgba(255, 0, 0, 0.8)",
        overviewRulerLane: vscode.OverviewRulerLane.Right,
    });
    decorationTypeWarning = vscode.window.createTextEditorDecorationType({
        backgroundColor: "rgba(255, 165, 0, 0.2)",
        border: "1px solid rgba(255, 165, 0, 0.5)",
        borderRadius: "2px",
        overviewRulerColor: "rgba(255, 165, 0, 0.8)",
        overviewRulerLane: vscode.OverviewRulerLane.Right,
    });
    decorationTypeInfo = vscode.window.createTextEditorDecorationType({
        backgroundColor: "rgba(100, 180, 255, 0.2)",
        border: "1px solid rgba(100, 180, 255, 0.5)",
        borderRadius: "2px",
        overviewRulerColor: "rgba(100, 180, 255, 0.8)",
        overviewRulerLane: vscode.OverviewRulerLane.Right,
    });
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = "a11y.showStatistics";
    context.subscriptions.push(statusBarItem);
    if (isEnabled) {
        enableA11y(context, supportedLangs).then(() => {
            checkAllFiles();
        });
        statusBarItem.show();
    }
    // --- Register Commands --- //
    const enableCommand = vscode.commands.registerCommand("a11y.enable", async () => {
        await enableA11y(context, supportedLangs);
        isEnabled = true;
        await context.globalState.update("a11yEnabled", true);
        statusBarItem.show();
        await checkAllFiles();
        vscode.window.showInformationMessage("Accessibility Assistant Enabled - All files checked");
    });
    const disableCommand = vscode.commands.registerCommand("a11y.disable", async () => {
        isEnabled = false;
        await context.globalState.update("a11yEnabled", false);
        fileWatcher?.dispose();
        fileWatcher = undefined;
        vscode.window.showInformationMessage("Accessibility Assistant Disabled");
        diagnosticsCollection.clear();
        clearDecorations();
        statusBarItem.hide();
        updateStatisticsPanel();
    });
    const toggleCommand = vscode.commands.registerCommand("a11y.toggle", async () => {
        if (isEnabled) {
            await vscode.commands.executeCommand("a11y.disable");
        }
        else {
            await vscode.commands.executeCommand("a11y.enable");
        }
    });
    const checkCurrentFileCommand = vscode.commands.registerCommand("a11y.checkCurrentFile", async () => {
        const editor = vscode.window.activeTextEditor;
        if (editor && supportedLangs.includes(editor.document.languageId)) {
            await checkFile(editor.document.uri);
            const fileType = editor.document.languageId === "css" ? "CSS" : "TSX/JSX/HTML";
            vscode.window.showInformationMessage(`Accessibility check completed for current ${fileType} file`);
        }
        else {
            vscode.window.showWarningMessage("Current file is not a supported type (TSX, JSX, HTML, CSS)");
        }
    });
    const checkAllFilesCommand = vscode.commands.registerCommand("a11y.checkAllFiles", async () => {
        await checkAllFiles();
        vscode.window.showInformationMessage("Accessibility check completed for all files");
    });
    const autoFixCommand = vscode.commands.registerCommand("a11y.autoFix", async (args) => {
        if (!args)
            return;
        const document = await vscode.workspace.openTextDocument(vscode.Uri.parse(args.uri));
        const editor = await vscode.window.showTextDocument(document);
        const fixer = new autoFixes_1.autoFixer();
        const parsedUri = vscode.Uri.parse(args.uri);
        let allDiagsForFile = [];
        diagnosticsCollection.forEach((collUri, diags) => {
            if (collUri.fsPath === parsedUri.fsPath) {
                allDiagsForFile = [...diags];
            }
        });
        // If the file has no diagnostics yet (e.g. hover tooltip was opened before
        // the first check completed), run a fresh check and retry once.
        if (allDiagsForFile.length === 0) {
            await checkFile(document.uri);
            diagnosticsCollection.forEach((collUri, diags) => {
                if (collUri.fsPath === parsedUri.fsPath) {
                    allDiagsForFile = [...diags];
                }
            });
        }
        const diagnostic = allDiagsForFile.find((d) => d.message.startsWith(diagnosticsMessages_1.diagnosticsMessages[args.key].message) &&
            d.range.start.line === args.line);
        if (!diagnostic) {
            vscode.window.showWarningMessage(`Could not find diagnostic for "${args.key}" on line ${args.line + 1}. ` +
                `The issue may have already been fixed, or the file may need to be re-checked.`);
            return;
        }
        const fixes = fixer.provideCodeActions(document, diagnostic.range, {
            diagnostics: [diagnostic],
            only: undefined,
            triggerKind: 1,
        });
        const fix = fixes?.find((f) => f.isPreferred && f.edit) ?? fixes?.[0];
        if (fix?.edit) {
            await vscode.workspace.applyEdit(fix.edit);
            sessionStats.totalIssuesFixed++;
            vscode.window.showInformationMessage(`✓ Fixed: ${args.key}`);
            await checkFile(document.uri);
        }
        else {
            vscode.window.showWarningMessage(`No automatic fix available for "${args.key}". Please fix manually.`);
        }
    });
    // --- Fix All Issues in Current File --- //
    const fixAllInFileCommand = vscode.commands.registerCommand("a11y.fixAllInFile", async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage("No active file to fix.");
            return;
        }
        if (!supportedLangs.includes(editor.document.languageId)) {
            vscode.window.showWarningMessage("Current file is not a supported type (TSX, JSX, HTML, CSS)");
            return;
        }
        const uri = editor.document.uri;
        await checkFile(uri);
        const fixer = new autoFixes_1.autoFixer();
        let fixedCount = 0;
        let skippedCount = 0;
        const maxPasses = 50;
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "Fixing accessibility issues...",
            cancellable: false,
        }, async (progress) => {
            for (let pass = 0; pass < maxPasses; pass++) {
                const document = editor.document;
                const diagnostics = [...(diagnosticsCollection.get(uri) || [])];
                if (diagnostics.length === 0)
                    break;
                diagnostics.sort((a, b) => a.range.start.line - b.range.start.line ||
                    a.range.start.character - b.range.start.character);
                let appliedThisPass = false;
                for (const diagnostic of diagnostics) {
                    const actions = fixer.provideCodeActions(document, diagnostic.range, {
                        diagnostics: [diagnostic],
                        only: undefined,
                        triggerKind: 1,
                    });
                    const fix = actions?.[0];
                    if (fix?.edit) {
                        const success = await vscode.workspace.applyEdit(fix.edit);
                        if (success) {
                            fixedCount++;
                            appliedThisPass = true;
                            progress.report({
                                message: `Fixed ${fixedCount} issue(s)…`,
                            });
                            await checkFile(uri);
                            break;
                        }
                        else {
                            skippedCount++;
                        }
                    }
                    else {
                        skippedCount++;
                    }
                }
                if (!appliedThisPass)
                    break;
            }
        });
        sessionStats.totalIssuesFixed += fixedCount;
        updateStatisticsPanel();
        const remaining = (diagnosticsCollection.get(uri) || []).length;
        if (fixedCount === 0 && skippedCount === 0) {
            vscode.window.showInformationMessage("✓ No fixable accessibility issues found in this file.");
        }
        else if (remaining === 0) {
            vscode.window.showInformationMessage(`✓ Fixed all ${fixedCount} accessibility issue(s) in this file.`);
        }
        else {
            vscode.window.showInformationMessage(`✓ Fixed ${fixedCount} issue(s). ${remaining} issue(s) require manual attention.`);
        }
    });
    const showStatisticsCommand = vscode.commands.registerCommand("a11y.showStatistics", async () => {
        if (statisticsPanel) {
            statisticsPanel.reveal(vscode.ViewColumn.Two);
        }
        else {
            const allDiagnostics = getAllDiagnostics();
            const stats = (0, allyChecker_1.getA11yStatistics)(allDiagnostics);
            statisticsPanel = vscode.window.createWebviewPanel("a11yStats", "Accessibility Statistics Dashboard", vscode.ViewColumn.Two, {
                enableScripts: true,
                retainContextWhenHidden: true,
            });
            statisticsPanel.webview.html = (0, dashboardWebview_1.generateStatisticsHTML)(stats, sessionStats);
            statisticsPanel.onDidDispose(() => {
                statisticsPanel = undefined;
            });
        }
    });
    const openSettingsCommand = vscode.commands.registerCommand("a11y.openSettings", async () => {
        const panel = vscode.window.createWebviewPanel("a11ySettings", "Accessibility Assistant Settings", vscode.ViewColumn.Two, { enableScripts: true });
        panel.webview.html = (0, settingsWebview_1.generateSettingsHTML)();
        panel.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case "updateSettings":
                    const config = vscode.workspace.getConfiguration("a11yAssistant");
                    await config.update("enabledRules", message.enabledRules, vscode.ConfigurationTarget.Workspace);
                    if (Array.isArray(message.checkedFiles)) {
                        await config.update("checkedFiles", message.checkedFiles, vscode.ConfigurationTarget.Workspace);
                        diagnosticsCollection.forEach((uri) => {
                            if (!isCheckedFile(uri)) {
                                diagnosticsCollection.delete(uri);
                            }
                        });
                    }
                    vscode.window.showInformationMessage("Settings updated successfully");
                    if (isEnabled) {
                        await checkAllFiles();
                    }
                    break;
            }
        }, undefined, context.subscriptions);
    });
    const exportReportCommand = vscode.commands.registerCommand("a11y.exportReport", async () => {
        const allDiagnostics = getAllDiagnostics();
        const report = (0, reportGenerator_1.generateTextReport)(allDiagnostics);
        const doc = await vscode.workspace.openTextDocument({
            content: report,
            language: "markdown",
        });
        await vscode.window.showTextDocument(doc);
    });
    const toggleVisualsCommand = vscode.commands.registerCommand("a11y.toggleVisuals", async () => {
        const config = vscode.workspace.getConfiguration("a11yAssistant");
        const currentValue = config.get("showVisualOverlays", true);
        await config.update("showVisualOverlays", !currentValue, true);
        if (!currentValue) {
            updateDecorations(vscode.window.activeTextEditor);
            vscode.window.showInformationMessage("Visual overlays enabled");
        }
        else {
            clearDecorations();
            vscode.window.showInformationMessage("Visual overlays disabled");
        }
    });
    const showQuickPickCommand = vscode.commands.registerCommand("a11y.showQuickPick", async () => {
        const items = [
            {
                label: "$(check) Check Current File",
                command: "a11y.checkCurrentFile",
            },
            {
                label: "$(checklist) Check All Files",
                command: "a11y.checkAllFiles",
            },
            { label: "$(tools) Fix All in File", command: "a11y.fixAllInFile" },
            { label: "$(graph) Show Statistics", command: "a11y.showStatistics" },
            {
                label: "$(settings-gear) Open Settings",
                command: "a11y.openSettings",
            },
            { label: "$(export) Export Report", command: "a11y.exportReport" },
            {
                label: "$(eye) Toggle Visual Overlays",
                command: "a11y.toggleVisuals",
            },
        ];
        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: "Select an accessibility action",
        });
        if (selected) {
            await vscode.commands.executeCommand(selected.command);
        }
    });
    context.subscriptions.push(enableCommand, disableCommand, toggleCommand, checkCurrentFileCommand, checkAllFilesCommand, autoFixCommand, fixAllInFileCommand, showStatisticsCommand, openSettingsCommand, exportReportCommand, toggleVisualsCommand, showQuickPickCommand, diagnosticsCollection);
    // --- Initial State Check and Listeners --- //
    const hasBeenConfigured = context.globalState.get("a11yConfigured", false);
    if (!hasBeenConfigured) {
        vscode.window
            .showInformationMessage("Enable Accessibility Assistant?", "Enable", "Not Now")
            .then(async (selection) => {
            // Mark as configured regardless of choice so we never prompt again.
            await context.globalState.update("a11yConfigured", true);
            if (selection === "Enable") {
                await vscode.commands.executeCommand("a11y.enable");
            }
        });
    }
    vscode.window.onDidChangeActiveTextEditor(async (editor) => {
        if (isEnabled && editor) {
            const supportedLangs = [
                "typescriptreact",
                "javascriptreact",
                "html",
                "css",
            ];
            if (supportedLangs.includes(editor.document.languageId)) {
                await checkFile(editor.document.uri);
            }
            updateDecorations(editor);
        }
    }, null, context.subscriptions);
    vscode.workspace.onDidChangeTextDocument((event) => {
        if (isEnabled &&
            vscode.window.activeTextEditor?.document === event.document) {
            setTimeout(() => updateDecorations(vscode.window.activeTextEditor), 500);
        }
    }, null, context.subscriptions);
    vscode.workspace.onDidSaveTextDocument(async (document) => {
        if (supportedLangs.includes(document.languageId) && isEnabled) {
            const oldDiagnostics = diagnosticsCollection.get(document.uri) || [];
            const oldCount = oldDiagnostics.length;
            await checkFile(document.uri);
            const newDiagnostics = diagnosticsCollection.get(document.uri) || [];
            const newCount = newDiagnostics.length;
            if (oldCount > newCount) {
                const fixed = oldCount - newCount;
                sessionStats.totalIssuesFixed += fixed;
                updateStatisticsPanel();
            }
        }
    }, null, context.subscriptions);
}
/**
 * Activates live checking by registering a file-system watcher, a hover
 * provider that renders WCAG guidance tooltips, and the CodeActionProvider
 * that powers quick fixes.
 *
 * Separated from `activate` so that the watcher and providers are only created
 * when the user explicitly enables the extension, rather than always on startup.
 *
 * The file system watcher is stored in the module-level `fileWatcher` variable
 * rather than pushed to `context.subscriptions`, so it can be disposed
 * independently when the extension is disabled without waiting for deactivation.
 *
 * The a11y.enable command calls checkAllFiles() immediately after this returns, which is
 * the correct and only place that initial scan should happen.
 *
 * @param context        The extension context, used to register disposables.
 * @param supportedLangs The language IDs to watch (`typescriptreact`, etc.).
 */
async function enableA11y(context, supportedLangs) {
    // --- File Watcher --- //
    // Dispose any previously active watcher before creating a new one, so that
    // repeated enable/disable cycles never leave orphaned watchers behind.
    fileWatcher?.dispose();
    fileWatcher = vscode.workspace.createFileSystemWatcher("**/*.{tsx,jsx,html,css}");
    fileWatcher.onDidChange((uri) => checkFile(uri));
    fileWatcher.onDidCreate((uri) => checkFile(uri));
    fileWatcher.onDidDelete((uri) => {
        diagnosticsCollection.delete(uri);
        sessionStats.filesChecked = Math.max(0, sessionStats.filesChecked - 1);
        updateStatisticsPanel();
    });
    if (!providersRegistered) {
        const hoverProvider = vscode.languages.registerHoverProvider(supportedLangs, {
            provideHover(document, position) {
                const diagnostics = diagnosticsCollection.get(document.uri) || [];
                const diag = diagnostics.find((d) => d.range.contains(position));
                if (!diag)
                    return null;
                const key = Object.keys(diagnosticsMessages_1.diagnosticsMessages).find((k) => diag.message.startsWith(diagnosticsMessages_1.diagnosticsMessages[k].message));
                if (!key)
                    return null;
                const markdown = new vscode.MarkdownString(undefined, true);
                markdown.isTrusted = true;
                markdown.appendMarkdown((0, diagnosticsMessages_1.getMarkdownMessage)(key, document.uri.toString(), diag.range.start.line));
                return new vscode.Hover(markdown, diag.range);
            },
        });
        const codeActions = vscode.languages.registerCodeActionsProvider(supportedLangs, new autoFixes_1.autoFixer(), { providedCodeActionKinds: autoFixes_1.autoFixer.providedCodeActionKinds });
        context.subscriptions.push(hoverProvider, codeActions);
        providersRegistered = true;
    }
    statusBarItem.show();
    updateStatusBar();
}
/**
 * Returns `true` if the given URI should be analysed based on the
 * `a11yAssistant.checkedFiles` workspace setting.
 *
 * When the list is empty (the default), all files in the workspace are
 * checked. When one or more paths are listed, only files whose `fsPath` ends
 * with one of the listed entries are included - allowing teams to restrict
 * analysis to specific components or directories.
 *
 * @param uri The URI of the file to test.
 */
function isCheckedFile(uri) {
    const config = vscode.workspace.getConfiguration("a11yAssistant");
    const insp = config.inspect("checkedFiles");
    const checkedFiles = (insp?.workspaceValue?.length ? insp.workspaceValue : undefined) ??
        (insp?.globalValue?.length ? insp.globalValue : undefined) ??
        insp?.defaultValue ??
        [];
    if (checkedFiles.length === 0)
        return true;
    const fsPath = uri.fsPath.replace(/\\/g, "/");
    return checkedFiles.some((entry) => fsPath.endsWith(entry.replace(/\\/g, "/")));
}
/**
 * Runs the accessibility checker against a single file and updates the
 * DiagnosticCollection with the results.
 *
 * Reads the current workspace configuration on every call so that rule enable/
 * disable and severity override changes take effect immediately without
 * restarting the extension. Duplicate diagnostics (same message + same line)
 * are deduplicated before being written to the collection.
 *
 * After updating diagnostics, refreshes the status bar, editor decorations,
 * and (if open) the statistics dashboard.
 *
 * @param uri The URI of the file to check. Silently returns early if the
 *            extension is disabled, if the file is not in the checked-files
 *            scope, or if it is not a supported language.
 */
async function checkFile(uri) {
    if (!isEnabled)
        return;
    if (!isCheckedFile(uri))
        return;
    try {
        const document = await vscode.workspace.openTextDocument(uri);
        const supportedLangs = [
            "typescriptreact",
            "javascriptreact",
            "html",
            "css",
        ];
        if (!supportedLangs.includes(document.languageId))
            return;
        const config = vscode.workspace.getConfiguration("a11yAssistant");
        const ALL_RULES = [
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
            "missingAutocomplete",
        ];
        const options = {
            enabledRules: config.get("enabledRules") || ALL_RULES,
            severityOverrides: config.get("severityOverrides"),
            maxDiagnosticsPerFile: config.get("maxDiagnosticsPerFile", 500),
            checkPerformance: config.get("checkPerformance", false),
        };
        const diagnostics = (0, allyChecker_1.runA11yCheck)(document.getText(), uri, options);
        const uniqueDiagnostics = Array.from(new Map(diagnostics.map((d) => [`${d.message}-${d.range.start.line}`, d])).values());
        if (uniqueDiagnostics.length > 0) {
            diagnosticsCollection.set(uri, uniqueDiagnostics);
        }
        else {
            diagnosticsCollection.delete(uri);
        }
        sessionStats.totalIssuesFound = getAllDiagnostics().length;
        sessionStats.filesChecked = countFilesInDiagnosticCollection();
        sessionStats.checksRun++;
        updateStatusBar();
        updateDecorations(vscode.window.activeTextEditor);
        updateStatisticsPanel();
    }
    catch (error) {
        console.error(`A11y check failed for ${uri.fsPath}`, error);
    }
}
/**
 * Discovers every `.tsx`, `.jsx`, `.html`, and `.css` file in the workspace
 * (excluding `node_modules`) and runs `checkFile` on each one in sequence.
 *
 * Displays a VS Code progress notification so the user can see how many files
 * have been processed. Used by `a11y.enable` (initial scan) and
 * `a11y.checkAllFiles` (manual rescan).
 */
async function checkAllFiles() {
    const files = await vscode.workspace.findFiles("**/*.{tsx,jsx,html,css}", "**/node_modules/**");
    if (files.length === 0)
        return;
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "Checking accessibility issues...",
        cancellable: false,
    }, async (progress) => {
        const increment = 100 / files.length;
        for (const file of files) {
            await checkFile(file);
            progress.report({ increment });
        }
    });
}
/**
 * Applies inline background and gutter decorations to the active editor to
 * give visual prominence to accessibility issues beyond the default squiggles.
 *
 * Decoration types are colour-coded by severity: red for errors, orange for
 * warnings, and blue for informational issues. The decorations respect the
 * `a11yAssistant.showVisualOverlays` workspace setting - when disabled, all
 * decorations are cleared.
 *
 * @param editor The text editor to decorate. Silently returns if `undefined`
 *               (e.g. when no editor is focused).
 */
function updateDecorations(editor) {
    if (!editor)
        return;
    const config = vscode.workspace.getConfiguration("a11yAssistant");
    const showVisuals = config.get("showVisualOverlays", true);
    if (!showVisuals) {
        clearDecorations();
        return;
    }
    const diagnostics = diagnosticsCollection.get(editor.document.uri) || [];
    const errorDecorations = [];
    const warningDecorations = [];
    const infoDecorations = [];
    diagnostics.forEach((diag) => {
        const decoration = {
            range: diag.range,
            hoverMessage: diag.message,
        };
        if (diag.severity === vscode.DiagnosticSeverity.Error) {
            errorDecorations.push(decoration);
        }
        else if (diag.severity === vscode.DiagnosticSeverity.Warning) {
            warningDecorations.push(decoration);
        }
        else if (diag.severity === vscode.DiagnosticSeverity.Information) {
            infoDecorations.push(decoration);
        }
    });
    editor.setDecorations(decorationTypeError, errorDecorations);
    editor.setDecorations(decorationTypeWarning, warningDecorations);
    editor.setDecorations(decorationTypeInfo, infoDecorations);
}
/**
 * Removes all accessibility decorations from every currently visible editor.
 * Called when the extension is disabled or when visual overlays are toggled off.
 */
function clearDecorations() {
    vscode.window.visibleTextEditors.forEach((editor) => {
        editor.setDecorations(decorationTypeError, []);
        editor.setDecorations(decorationTypeWarning, []);
        editor.setDecorations(decorationTypeInfo, []);
    });
}
/**
 * Refreshes the status bar item text with the current total error and warning
 * counts across all files in the DiagnosticCollection.
 * Shown as `⚠ A11y: N errors, N warnings` in the bottom-right of the window.
 */
function updateStatusBar() {
    if (!isEnabled)
        return;
    const allDiagnostics = getAllDiagnostics();
    const errorCount = allDiagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Error).length;
    const warningCount = allDiagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Warning).length;
    statusBarItem.text = `$(warning) A11y: ${errorCount} errors, ${warningCount} warnings`;
    statusBarItem.tooltip = "Click to view accessibility statistics";
    statusBarItem.show();
}
/**
 * Flattens the DiagnosticCollection into a single array containing all
 * diagnostics across every tracked file. Used for computing aggregate
 * statistics and for generating the text report.
 */
function getAllDiagnostics() {
    const allDiagnostics = [];
    diagnosticsCollection.forEach((uri, diagnostics) => {
        allDiagnostics.push(...diagnostics);
    });
    return allDiagnostics;
}
/**
 * Returns the number of distinct file URIs currently tracked by the
 * DiagnosticCollection, regardless of whether they have any issues.
 * Used to update the `filesChecked` session counter.
 */
function countFilesInDiagnosticCollection() {
    let count = 0;
    diagnosticsCollection.forEach(() => {
        count++;
    });
    return count;
}
/**
 * VS Code extension deactivation entry point.
 *
 * Called by the host when the workspace is closed or the extension is
 * uninstalled. Clears and disposes all VS Code resources (diagnostics,
 * decorations, status bar, webview panel, file watcher) to prevent memory leaks.
 */
function deactivate() {
    if (diagnosticsCollection) {
        diagnosticsCollection.clear();
        diagnosticsCollection.dispose();
    }
    if (decorationTypeError)
        decorationTypeError.dispose();
    if (decorationTypeWarning)
        decorationTypeWarning.dispose();
    if (decorationTypeInfo)
        decorationTypeInfo.dispose();
    if (statusBarItem)
        statusBarItem.dispose();
    if (statisticsPanel)
        statisticsPanel.dispose();
    // Dispose the watcher if it is still active (e.g. deactivated while enabled).
    fileWatcher?.dispose();
    fileWatcher = undefined;
    providersRegistered = false;
    isEnabled = false;
}
