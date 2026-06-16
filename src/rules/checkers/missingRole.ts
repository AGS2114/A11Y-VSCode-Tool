/**
 * Accessibility Checker - Missing Role
 *
 * Purpose:
 * Ensures that interactive elements (buttons, divs with click handlers, etc.)
 * have an explicit ARIA role when they rely on JavaScript for interaction
 *
 * Detection strategy:
 * 1. Identify interactive elements using patterns
 * 2. Skip natively semantic elements that already have implicit ARIA roles
 * 3. Extract the opening tag, considering JSX expressions
 * 4. Check for:
 *    - Any interactive event handlers (onClick, onKeyDown, etc.)
 *    - Presence of role attribute
 *    - Presence of tabIndex
 * 5. If element is interactive but has no role or tabIndex, flag it
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import {
  ElementPatterns,
  EventHandlerPatterns,
  AriaPatterns,
} from "../patterns";
import { severityFromString } from "../utils";

// Elements that already carry implicit ARIA roles and should never be flagged
// for a missing role - adding an explicit role to these is redundant at best.
const SEMANTIC_ELEMENTS = new Set([
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "summary",
  "details",
  "nav",
  "main",
  "header",
  "footer",
  "aside",
  "section",
  "article",
  "form",
]);

export function checkMissingRole(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  const line = lines[lineIndex];
  if (!ElementPatterns.INTERACTIVE.test(line)) return diagnostics;

  const elementStartLine = lineIndex;
  const elementStartCol = line.search(ElementPatterns.INTERACTIVE);

  const tagNameMatch = line
    .slice(elementStartCol)
    .match(/^<([a-zA-Z][a-zA-Z0-9]*)/);
  const tagName = tagNameMatch ? tagNameMatch[1].toLowerCase() : null;

  // Skip natively semantic elements - they already have implicit ARIA roles
  // and should never need an explicit role attribute to be accessible.
  if (tagName && SEMANTIC_ELEMENTS.has(tagName)) return diagnostics;

  // Extract full opening tag
  let openingTagText = "";
  let openingTagEndLine = lineIndex;
  let openingTagEndCol = 0;
  let depth = 0;
  let foundOpeningClose = false;
  let isSelfClosing = false;

  for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
    const currentLine = lines[i];
    for (
      let j = i === lineIndex ? elementStartCol : 0;
      j < currentLine.length;
      j++
    ) {
      const char = currentLine[j];
      openingTagText += char;
      if (char === "{") depth++;
      if (char === "}") depth--;
      if (char === ">" && depth === 0) {
        openingTagEndLine = i;
        openingTagEndCol = j + 1;
        foundOpeningClose = true;
        isSelfClosing = j > 0 && currentLine[j - 1] === "/";
        break;
      }
    }
    if (foundOpeningClose) break;
    openingTagText += "\n";
  }

  if (!foundOpeningClose) return diagnostics;

  const tagContent = openingTagText.trim();

  const hasInteractiveHandler =
    EventHandlerPatterns.ANY_INTERACTIVE.test(tagContent);
  const hasRole = AriaPatterns.HAS_ROLE.test(tagContent);
  const hasTabIndex = /tabIndex\s*=/i.test(tagContent);

  // Only flag if interactive but missing role/tabIndex
  if (!hasInteractiveHandler || hasRole || hasTabIndex) return diagnostics;

  // Determine element end position
  let elementEndLine = openingTagEndLine;
  let elementEndCol = openingTagEndCol;

  if (!isSelfClosing && tagName) {
    const closePattern = new RegExp(`</${tagName}\\s*>`, "i");
    let nestDepth = 1;

    for (
      let i = openingTagEndLine;
      i < Math.min(lines.length, lineIndex + 100);
      i++
    ) {
      const searchFrom = i === openingTagEndLine ? openingTagEndCol : 0;
      const lineSlice = lines[i].slice(searchFrom);

      const opens = (lineSlice.match(new RegExp(`<${tagName}\\b`, "gi")) || [])
        .length;
      const closes = (
        lineSlice.match(new RegExp(`</${tagName}\\s*>`, "gi")) || []
      ).length;
      nestDepth += opens - closes;

      if (nestDepth <= 0) {
        const closeMatch = closePattern.exec(lineSlice);
        if (closeMatch) {
          elementEndLine = i;
          elementEndCol = searchFrom + closeMatch.index + closeMatch[0].length;
        }
        break;
      }
    }
  }

  const range = new vscode.Range(
    elementStartLine,
    elementStartCol,
    elementEndLine,
    elementEndCol,
  );

  const item = diagnosticsMessages["missingRole"];
  const severity =
    options.severityOverrides?.["missingRole"] ??
    severityFromString(diagnosticsMessages["missingRole"].severity);

  const diagnostic = new vscode.Diagnostic(range, item.message, severity);
  diagnostic.source = "A11y Assistant";
  diagnostic.code = item.criterion;

  if (severity === vscode.DiagnosticSeverity.Error) {
    diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
  }

  diagnostics.push(diagnostic);
  return diagnostics;
}
