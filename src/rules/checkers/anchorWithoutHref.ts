/**
 * Accessibility Checker - Anchor element without href
 *
 * Purpose:
 * Detects <a> (anchor) elements that do not contain a valid href attribute
 * and are not explicitly repurposed with role="button"
 *
 * Detection strategy:
 * 1. Scans each line for opening <a> tags using regex
 * 2. Uses TagParser.extractOpeningTag to safely extract the full tag, including multi-line tags
 * 3. Extracts href using AttributeExtractor
 * 4. Determines invalid cases:
 *    - href attribute missing entirely
 *    - href attribute present but empty (href="")
 * 5. Excludes valid accessibility patterns where role="button" is explicitly defined
 * 6. Locates the closing </a> tag to highlight the full element range
 * 7. Creates and returns a VSCode Diagnostic representing the accessibility violation
 **/

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { createDiagnostic, severityFromString } from "../utils";
import {
  TagParser,
  AttributeExtractor,
  AttributePatterns,
  AriaPatterns,
} from "../patterns";

export function checkAnchorWithoutHref(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  // Iteratively searches the current line for all <a> opening tags
  // Uses RegExp.exec in a loop to support multiple anchors per line
  const anchorStartRegex = /<a\b/gi;
  let match;

  while ((match = anchorStartRegex.exec(line)) !== null) {
    const startIndex = match.index;
    const startLine = lineIndex;

    // Extracts the complete opening <a> tag, supporting multi-line attributes
    // Prevents false analysis on incomplete or partially parsed tags
    const {
      tag: fullTag,
      endLine: openingEndLine,
      endCol: openingEndIndex,
      found: tagComplete,
    } = TagParser.extractOpeningTag(lines, lineIndex, startIndex);

    if (tagComplete) {
      const href = AttributeExtractor.getHref(fullTag);
      const hrefAttributePresent =
        AttributePatterns.HREF_ATTRIBUTE.test(fullTag);
      const hasEmptyHref = hrefAttributePresent && href === "";
      const hasNoHref = !hrefAttributePresent;
      const hasRoleButton = AriaPatterns.HAS_ROLE_BUTTON.test(fullTag);

      if ((hasNoHref || hasEmptyHref) && !hasRoleButton) {
        // Searches forward to locate the corresponding closing </a> tag which allows the
        // diagnostic to cover the full element range instead of only the opening tag
        let closingLine = openingEndLine;
        let closingIndex = -1;
        let foundClosing = false;

        // Handles self-closing anchor tags (<a />), which do not have a separate closing tag
        const isSelfClosing = TagParser.isSelfClosing(fullTag);

        if (isSelfClosing) {
          closingLine = openingEndLine;
          closingIndex = openingEndIndex;
          foundClosing = true;
        } else {
          while (closingLine < lines.length && !foundClosing) {
            const closingLineText = lines[closingLine];
            const searchFrom =
              closingLine === openingEndLine ? openingEndIndex : 0;
            const closingMatch = closingLineText
              .substring(searchFrom)
              .match(/<\/a>/i);

            if (closingMatch) {
              closingIndex =
                searchFrom + closingMatch.index! + closingMatch[0].length;
              foundClosing = true;
              break;
            }

            closingLine++;
          }
        }

        if (foundClosing) {
          const item = diagnosticsMessages["anchorWithoutHref"];
          const range = new vscode.Range(
            new vscode.Position(startLine, startIndex),
            new vscode.Position(closingLine, closingIndex),
          );
          const severity =
            options.severityOverrides?.["anchorWithoutHref"] ??
            severityFromString(
              diagnosticsMessages["anchorWithoutHref"].severity,
            );
          const diagnostic = new vscode.Diagnostic(
            range,
            item.message,
            severity,
          );
          diagnostic.source = "A11y Assistant";
          diagnostic.code = item.criterion;
          if (severity === vscode.DiagnosticSeverity.Error) {
            diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
          }
          diagnostics.push(diagnostic);
        } else {
          diagnostics.push(
            createDiagnostic(
              "anchorWithoutHref",
              startLine,
              startIndex,
              openingEndLine === startLine ? openingEndIndex : line.length,
              options,
            ),
          );
        }
      }
    }
  }

  return diagnostics;
}
