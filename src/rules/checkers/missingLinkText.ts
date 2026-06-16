/**
 * Accessibility Checker - Missing Link Text
 *
 * Purpose:
 * Ensures that <a> elements contain accessible text content, or have
 * alternative labels via aria-label, aria-labelledby, or title attributes
 *
 * Detection strategy:
 * 1. Detect anchor tags on the current line using a regex pattern
 * 2. Collect the full anchor content up to the closing </a> tag
 * 3. Check for aria-label, aria-labelledby, or title attributes within the anchor
 * 4. If no accessible text or label is found, create a diagnostic warning about missing link text
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import {
  ElementPatterns,
  AriaPatterns,
  AttributePatterns,
  TagParser,
} from "../patterns";
import { severityFromString } from "../utils";

export function checkMissingLinkText(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  if (!ElementPatterns.ANCHOR.test(lines[lineIndex])) return diagnostics;

  const linkStartLine = lineIndex;
  const linkStartCol = lines[lineIndex].search(ElementPatterns.ANCHOR);
  let linkEndLine = lineIndex;
  let collectedText = "";
  let foundClosingTag = false;

  // Collect anchor content up to closing </a>
  for (let i = lineIndex; i < Math.min(lines.length, lineIndex + 50); i++) {
    const line = lines[i];
    collectedText += line + "\n";

    if (ElementPatterns.ANCHOR_CLOSE.test(line)) {
      linkEndLine = i;
      foundClosingTag = true;
      break;
    }
  }

  if (!foundClosingTag) return diagnostics;

  // Check for accessible labeling attributes
  const hasAriaLabel = AriaPatterns.HAS_ARIA_LABEL.test(collectedText);
  const hasAriaLabelledBy =
    AriaPatterns.HAS_ARIA_LABELLEDBY.test(collectedText);
  const hasTitle = AttributePatterns.TITLE_ATTRIBUTE.test(collectedText);

  if (hasAriaLabel || hasAriaLabelledBy || hasTitle) return diagnostics;

  // Extract inner content of anchor
  const contentMatch = collectedText.match(/<a\b[^>]*>([\s\S]*?)<\/a>/i);
  if (!contentMatch) return diagnostics;

  const innerContent = contentMatch[1];
  const strippedContent = TagParser.stripTagsAndExpressions(innerContent);

  if (strippedContent.length === 0) {
    const lastLine = lines[linkEndLine];
    const closingTagIndex = lastLine.indexOf("</a>");
    const linkEndCol =
      closingTagIndex !== -1 ? closingTagIndex + 4 : lastLine.length;

    const range = new vscode.Range(
      linkStartLine,
      linkStartCol,
      linkEndLine,
      linkEndCol,
    );
    const item = diagnosticsMessages["missingLinkText"];
    const severity =
      options.severityOverrides?.["missingLinkText"] ??
      severityFromString(diagnosticsMessages["missingLinkText"].severity);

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
