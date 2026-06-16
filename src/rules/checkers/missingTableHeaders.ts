/**
 * Accessibility Checker - Missing Table Headers
 *
 * Purpose:
 * Ensures that HTML tables include header cells (<th>) or
 * ARIA column headers for proper screen reader navigation
 *
 * Detection strategy:
 * 1. Only proceed if the current line contains a <table> element
 * 2. Scan up to the next 100 lines for:
 *    - <th> elements or role="columnheader"
 *    - </table> closing tag to determine table bounds
 * 3. If no headers are found, generate a diagnostic covering the entire table element
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { ElementPatterns } from "../patterns";
import { severityFromString } from "../utils";

export function checkMissingTableHeaders(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  if (!ElementPatterns.TABLE.test(lines[lineIndex])) return diagnostics;

  let hasHeader = false;
  let tableEndLine = lineIndex;
  let tableEndCol = lines[lineIndex].length;

  for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 100); i++) {
    const line = lines[i];

    // Detect <th> or role="columnheader"
    if (
      ElementPatterns.TABLE_HEADER.test(line) ||
      /role\s*=\s*["']columnheader["']/i.test(line)
    ) {
      hasHeader = true;
      break;
    }

    // Detect closing </table> tag
    const closingMatch = line.match(/<\/table>/i);
    if (closingMatch) {
      tableEndLine = i;
      tableEndCol = closingMatch.index! + closingMatch[0].length;
      break;
    }
  }

  if (!hasHeader) {
    const tableStartCol = lines[lineIndex].search(ElementPatterns.TABLE);

    const range = new vscode.Range(
      lineIndex,
      tableStartCol,
      tableEndLine,
      tableEndCol,
    );

    const item = diagnosticsMessages["missingTableHeaders"];
    const severity =
      options.severityOverrides?.["missingTableHeaders"] ??
      severityFromString(diagnosticsMessages["missingTableHeaders"].severity);

    const diagnostic = new vscode.Diagnostic(range, item.message, severity);
    diagnostic.source = "A11y Assistant";
    diagnostic.code = item.criterion;

    if (severity === vscode.DiagnosticSeverity.Error) {
      diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
    }

    diagnostics.push(diagnostic);
  }

  return diagnostics;
}
