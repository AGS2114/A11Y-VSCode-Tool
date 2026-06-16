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
exports.IssuesTreeDataProvider = exports.IssueTreeItem = void 0;
const vscode = __importStar(require("vscode"));
const diagnosticsMessages_1 = require("./diagnosticsMessages");
class IssueTreeItem extends vscode.TreeItem {
    constructor(label, collapsibleState, count, command) {
        super(label, collapsibleState);
        this.label = label;
        this.collapsibleState = collapsibleState;
        this.count = count;
        this.command = command;
        if (count !== undefined) {
            this.description = count.toString();
            this.tooltip = `${count} issue(s)`;
        }
    }
}
exports.IssueTreeItem = IssueTreeItem;
class IssuesTreeDataProvider {
    constructor(getDiagnostics) {
        this.getDiagnostics = getDiagnostics;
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
            return this.getCategoryItems();
        }
        return [];
    }
    getCategoryItems() {
        const diagnostics = this.getDiagnostics();
        const categoryMap = new Map();
        diagnostics.forEach((diag) => {
            const key = Object.keys(diagnosticsMessages_1.diagnosticsMessages).find((k) => diagnosticsMessages_1.diagnosticsMessages[k].message === diag.message);
            if (key) {
                const category = diagnosticsMessages_1.diagnosticsMessages[key].category;
                categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
            }
        });
        const items = [];
        categoryMap.forEach((count, category) => {
            items.push(new IssueTreeItem(category, vscode.TreeItemCollapsibleState.None, count));
        });
        return items.sort((a, b) => (b.count || 0) - (a.count || 0));
    }
}
exports.IssuesTreeDataProvider = IssuesTreeDataProvider;
