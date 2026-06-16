/**
 * Shared Types - Accessibility Assistant
 *
 * Purpose:
 * Defines the shared option types passed from the extension host into the
 * accessibility checker and propagated down to every individual rule checker.
 * Keeping these in a single file ensures the checker, extension, and any
 * future consumers all agree on the same interface without circular imports.
 */

import * as vscode from "vscode";

/**
 * Configuration options for a single accessibility check run.
 * Passed from the extension host (extension.tsx → checkFile) into runA11yCheck,
 * which forwards the same object to every individual rule checker so that
 * per-rule enable/disable and severity overrides are applied consistently.
 */
export interface A11yCheckOptions {
  /** Rule keys to run. If omitted, all rules are run. */
  enabledRules?: string[];

  /**
   * Map of rule key → DiagnosticSeverity override.
   * Allows workspace settings to promote or demote individual rule severities
   * without requiring code changes.
   */
  severityOverrides?: { [key: string]: vscode.DiagnosticSeverity };

  /**
   * Maximum number of diagnostics to emit per file.
   * Prevents the Problems panel from being flooded on very large files.
   * Defaults to 500 when not specified.
   */
  maxDiagnosticsPerFile?: number;

  /**
   * When true, the checker logs elapsed time and issue count to the console
   * after each run. Useful during development to identify slow checkers.
   */
  checkPerformance?: boolean;
}
