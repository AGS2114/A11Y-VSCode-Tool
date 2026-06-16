/**
 * Accessibility Checker - Missing Skip Link
 *
 * Purpose:
 * Ensures that pages include a "skip to main content" link for
 * keyboard users and screen reader users
 *
 * Detection strategy:
 * 1. Look for a skip link pattern in the text
 * 2. If not found, locate the <body> tag and mark that line
 * 3. Create a diagnostic pointing to the <body> line as the location
 *    where a skip link should be added
 */

import * as vscode from "vscode";
import { A11yCheckOptions } from "../types";
import { ElementPatterns, ContentPatterns } from "../patterns";
import { createDiagnostic } from "../utils";

export function checkMissingSkipLink(
  text: string,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  // If no skip link exists
  if (!ContentPatterns.SKIP_LINK.test(text)) {
    // Find the <body> tag as a reference point
    if (ElementPatterns.BODY.test(text)) {
      const lines = text.split("\n");
      const bodyLineIndex = lines.findIndex((line) =>
        ElementPatterns.BODY.test(line),
      );

      if (bodyLineIndex !== -1) {
        diagnostics.push(
          createDiagnostic(
            "missingSkipLink",
            bodyLineIndex,
            0,
            lines[bodyLineIndex].length,
            options,
          ),
        );
      }
    }
  }

  return diagnostics;
}
