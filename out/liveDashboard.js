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
exports.LiveDashboard = void 0;
const vscode = __importStar(require("vscode"));
const allyChecker_1 = require("./allyChecker");
class LiveDashboard {
    constructor(getDiagnostics, getSessionStats) {
        this.getDiagnostics = getDiagnostics;
        this.getSessionStats = getSessionStats;
    }
    show(context) {
        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.Two);
            return;
        }
        this.panel = vscode.window.createWebviewPanel("a11yLiveDashboard", "📊 Live Accessibility Dashboard", vscode.ViewColumn.Two, {
            enableScripts: true,
            retainContextWhenHidden: true,
        });
        this.panel.webview.html = this.getHTML();
        this.updateInterval = setInterval(() => {
            this.updateDashboard();
        }, 1000);
        this.panel.onDidDispose(() => {
            this.panel = undefined;
            if (this.updateInterval) {
                clearInterval(this.updateInterval);
            }
        });
        this.updateDashboard();
    }
    updateDashboard() {
        if (!this.panel)
            return;
        const diagnostics = this.getDiagnostics();
        const stats = (0, allyChecker_1.getA11yStatistics)(diagnostics);
        const sessionStats = this.getSessionStats();
        this.panel.webview.postMessage({
            command: "update",
            stats,
            sessionStats,
            timestamp: new Date().toLocaleTimeString(),
        });
    }
    getHTML() {
        return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: var(--vscode-font-family);
            background: var(--vscode-editor-background);
            color: var(--vscode-foreground);
            padding: 20px;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid var(--vscode-panel-border);
          }
          h1 { font-size: 2em; font-weight: 300; }
          .live-indicator {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .pulse {
            width: 10px;
            height: 10px;
            background: #4ec9b0;
            border-radius: 50%;
            animation: pulse 2s infinite;
          }
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
          }
          .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
          }
          .stat-card {
            background: var(--vscode-editor-inactiveSelectionBackground);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 20px;
            transition: transform 0.2s;
          }
          .stat-card:hover { transform: translateY(-2px); }
          .stat-number {
            font-size: 2.5em;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .stat-label {
            font-size: 0.9em;
            color: var(--vscode-descriptionForeground);
            text-transform: uppercase;
          }
          .update-flash { animation: flash 0.5s; }
          @keyframes flash {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📊 Live Accessibility Dashboard</h1>
          <div class="live-indicator">
            <div class="pulse"></div>
            <span id="timestamp">--:--:--</span>
          </div>
        </div>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-number" id="total-issues" style="color: #f48771;">0</div>
            <div class="stat-label">Total Issues</div>
          </div>
          <div class="stat-card">
            <div class="stat-number" id="issues-fixed" style="color: #4ec9b0;">0</div>
            <div class="stat-label">Issues Fixed</div>
          </div>
          <div class="stat-card">
            <div class="stat-number" id="files-checked" style="color: #6fd2ff;">0</div>
            <div class="stat-label">Files Checked</div>
          </div>
          <div class="stat-card">
            <div class="stat-number" id="fix-rate" style="color: #dcdcaa;">0%</div>
            <div class="stat-label">Fix Rate</div>
          </div>
        </div>
        <script>
          const vscode = acquireVsCodeApi();
          window.addEventListener('message', event => {
            const message = event.data;
            if (message.command === 'update') {
              updateDashboard(message.stats, message.sessionStats, message.timestamp);
            }
          });
          function updateDashboard(stats, sessionStats, timestamp) {
            document.getElementById('timestamp').textContent = timestamp;
            updateElement('total-issues', stats.total);
            updateElement('issues-fixed', sessionStats.totalIssuesFixed);
            updateElement('files-checked', sessionStats.filesChecked);
            const fixRate = sessionStats.totalIssuesFound > 0 
              ? Math.round((sessionStats.totalIssuesFixed / sessionStats.totalIssuesFound) * 100)
              : 0;
            updateElement('fix-rate', fixRate + '%');
          }
          function updateElement(id, value) {
            const el = document.getElementById(id);
            if (el && el.textContent !== value.toString()) {
              el.textContent = value;
              el.classList.add('update-flash');
              setTimeout(() => el.classList.remove('update-flash'), 500);
            }
          }
        </script>
      </body>
      </html>
    `;
    }
}
exports.LiveDashboard = LiveDashboard;
