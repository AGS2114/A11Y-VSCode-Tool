"use strict";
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
exports.StatsTreeDataProvider = exports.StatsTreeItem = void 0;
const vscode = __importStar(require("vscode"));
class StatsTreeItem extends vscode.TreeItem {
    constructor(label, value, collapsibleState, children, iconPath) {
        super(label, collapsibleState);
        this.label = label;
        this.value = value;
        this.collapsibleState = collapsibleState;
        this.children = children;
        this.iconPath = iconPath;
        this.description = value.toString();
        this.tooltip = `${label}: ${value}`;
    }
}
exports.StatsTreeItem = StatsTreeItem;
class StatsTreeDataProvider {
    constructor(getDiagnostics, getSessionStats) {
        this.getDiagnostics = getDiagnostics;
        this.getSessionStats = getSessionStats;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            return this.getRootItems();
        }
        return element.children || [];
    }
    getRootItems() {
        const diagnostics = this.getDiagnostics();
        const sessionStats = this.getSessionStats();
        const errors = diagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Error).length;
        const warnings = diagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Warning).length;
        const infos = diagnostics.filter((d) => d.severity === vscode.DiagnosticSeverity.Information).length;
        return [
            new StatsTreeItem("🎯 Total Issues", diagnostics.length, vscode.TreeItemCollapsibleState.None, undefined, new vscode.ThemeIcon("warning", new vscode.ThemeColor("list.errorForeground"))),
            new StatsTreeItem("✅ Issues Fixed", sessionStats.totalIssuesFixed, vscode.TreeItemCollapsibleState.None, undefined, new vscode.ThemeIcon("check", new vscode.ThemeColor("testing.iconPassed"))),
            new StatsTreeItem("📁 Files Checked", sessionStats.filesChecked, vscode.TreeItemCollapsibleState.None, undefined, new vscode.ThemeIcon("file")),
            new StatsTreeItem("🔴 Errors", errors, vscode.TreeItemCollapsibleState.None, undefined, new vscode.ThemeIcon("error", new vscode.ThemeColor("list.errorForeground"))),
            new StatsTreeItem("🟡 Warnings", warnings, vscode.TreeItemCollapsibleState.None, undefined, new vscode.ThemeIcon("warning", new vscode.ThemeColor("list.warningForeground"))),
            new StatsTreeItem("ℹ️ Info", infos, vscode.TreeItemCollapsibleState.None, undefined, new vscode.ThemeIcon("info")),
            new StatsTreeItem("📊 Fix Rate", `${this.calculateFixRate(sessionStats)}%`, vscode.TreeItemCollapsibleState.None, undefined, new vscode.ThemeIcon("graph")),
        ];
    }
    calculateFixRate(stats) {
        const total = stats.totalIssuesFound;
        if (total === 0)
            return 0;
        return Math.round((stats.totalIssuesFixed / total) * 100);
    }
}
exports.StatsTreeDataProvider = StatsTreeDataProvider;
