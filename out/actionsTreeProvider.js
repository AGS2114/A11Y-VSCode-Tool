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
exports.ActionsTreeDataProvider = exports.ActionTreeItem = void 0;
const vscode = __importStar(require("vscode"));
class ActionTreeItem extends vscode.TreeItem {
    constructor(label, command) {
        super(label, vscode.TreeItemCollapsibleState.None);
        this.label = label;
        this.command = command;
        this.command = command;
    }
}
exports.ActionTreeItem = ActionTreeItem;
class ActionsTreeDataProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren() {
        return [
            new ActionTreeItem("$(check) Check Current File", {
                command: "a11y.checkCurrentFile",
                title: "Check Current File",
            }),
            new ActionTreeItem("$(checklist) Check All Files", {
                command: "a11y.checkAllFiles",
                title: "Check All Files",
            }),
            new ActionTreeItem("$(tools) Fix All in File", {
                command: "a11y.fixAllInFile",
                title: "Fix All in File",
            }),
            new ActionTreeItem("$(export) Export Report", {
                command: "a11y.exportReport",
                title: "Export Report",
            }),
            new ActionTreeItem("$(settings-gear) Open Settings", {
                command: "a11y.openSettings",
                title: "Open Settings",
            }),
            new ActionTreeItem("$(eye) Toggle Visual Overlays", {
                command: "a11y.toggleVisuals",
                title: "Toggle Visual Overlays",
            }),
        ];
    }
}
exports.ActionsTreeDataProvider = ActionsTreeDataProvider;
