/**
 * Accessibility Checker - Heading hierarchy
 *
 * Purpose:
 * Detects improperly nested heading elements (<h1>–<h6>) where a heading
 * skips a level (e.g., <h1> followed by <h3>). Proper heading hierarchy is
 * important for screen readers and logical document structure, as outlined
 * in WCAG 2.1 Success Criterion 1.3.1
 *
 * Detection strategy:
 * 1. Scans the document line by line for heading tags (<h1>–<h6>)
 * 2. Records the heading level, line index, and match info
 * 3. Iterates through detected headings and compares each heading's level
 *    to the previous heading
 * 4. Flags cases where a heading level jumps by more than one (skipped level)
 * 5. Determines the range from the opening tag to the closing tag for the diagnostic
 * 6. Creates and returns a VSCode Diagnostic for each hierarchy violation
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { severityFromString } from "../utils";

export function checkHeadingHierarchy(
  text: string,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const headings: {
    level: number;
    lineIndex: number;
    match: RegExpExecArray;
  }[] = [];

  const lines = text.split("\n");

  // Find all headings in the document
  lines.forEach((line, lineIndex) => {
    const lineRegex = /<h([1-6])\b/gi;
    let match: RegExpExecArray | null;

    while ((match = lineRegex.exec(line))) {
      headings.push({ level: parseInt(match[1]), lineIndex, match });
    }
  });

  // Compare each heading to the previous heading
  for (let i = 1; i < headings.length; i++) {
    const current = headings[i];
    const previous = headings[i - 1];

    if (current.level - previous.level > 1) {
      // Determine the start and end positions for the diagnostic
      const startLine = current.lineIndex;
      const startCol = current.match.index ?? 0;

      let endLine = startLine;
      let endCol = lines[startLine].length;
      const closingTag = `</h${current.level}>`;

      // Try to locate the closing heading tag
      let found = false;
      for (let j = startLine; j < lines.length; j++) {
        const closingIndex = lines[j].indexOf(closingTag);
        if (closingIndex !== -1) {
          endLine = j;
          endCol = closingIndex + closingTag.length;
          found = true;
          break;
        }
      }

      // Fallback if no closing tag is found
      if (!found) {
        endLine = startLine;
        const openingTagEnd = lines[startLine].indexOf(">", startCol);
        endCol =
          openingTagEnd !== -1 ? openingTagEnd + 1 : lines[startLine].length;
      }

      const range = new vscode.Range(startLine, startCol, endLine, endCol);

      const item = diagnosticsMessages["poorHeadingHierarchy"];
      const severity =
        options.severityOverrides?.["poorHeadingHierarchy"] ??
        severityFromString(
          diagnosticsMessages["poorHeadingHierarchy"].severity,
        );

      const diagnostic = new vscode.Diagnostic(range, item.message, severity);
      diagnostic.source = "A11y Assistant";
      diagnostic.code = item.criterion;

      if (severity === vscode.DiagnosticSeverity.Error) {
        diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
      }

      diagnostics.push(diagnostic);
    }
  }

  return diagnostics;
}
