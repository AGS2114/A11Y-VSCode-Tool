/**
 * Accessibility Checker - Heading used for styling
 *
 * Purpose:
 * Detects headings (<h1>–<h6>) that appear to be used purely for visual
 * styling rather than conveying semantic structure. Headings used only
 * for styling can mislead screen reader users and disrupt document structure
 *
 * Detection strategy:
 * 1. Scans each line for heading tags using ElementPatterns.HEADING regex
 * 2. Determines the full opening tag, accounting for JSX expressions and nested braces
 * 3. Skips self-closing headings
 * 4. Finds the corresponding closing tag within a reasonable line range
 * 5. Extracts inner content, strips tags, and normalises text
 * 6. Flags headings as "styling-only" if:
 *    - Text appears stylistic (short or formatted content)
 *    - Contains only icons/components
 *    - Subheadings (h3–h6) followed immediately by a paragraph that provides actual content
 * 7. Creates a VSCode Diagnostic for any heading identified as styling-only
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { severityFromString, stripTagsAndNormalise } from "../utils";
import { ElementPatterns, TextValidator } from "../patterns";

export function checkHeadingUsedForStyling(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  const headingRegex = ElementPatterns.HEADING;
  let match;

  while ((match = headingRegex.exec(line)) !== null) {
    const headingLevel = match[1].toLowerCase();
    const headingStartLine = lineIndex;
    const headingStartCol = match.index;

    // Determine end of opening tag
    let openingTagEndLine = lineIndex;
    let openingTagEndCol = -1;
    let foundOpeningEnd = false;
    let depth = 0;
    let inString = false;
    let stringChar = "";

    for (let i = lineIndex; i < lines.length && !foundOpeningEnd; i++) {
      const currentLine = lines[i];
      const searchStart = i === lineIndex ? headingStartCol : 0;
      const searchText = currentLine.substring(searchStart);

      for (let j = 0; j < searchText.length; j++) {
        const char = searchText[j];
        const prevChar = j > 0 ? searchText[j - 1] : "";

        if (
          (char === '"' || char === "'" || char === "`") &&
          prevChar !== "\\"
        ) {
          if (inString && char === stringChar) {
            inString = false;
            stringChar = "";
          } else if (!inString) {
            inString = true;
            stringChar = char;
          }
        }

        if (!inString) {
          if (char === "{") depth++;
          else if (char === "}") depth--;
          else if (char === ">" && depth === 0) {
            openingTagEndLine = i;
            openingTagEndCol = searchStart + j + 1;
            foundOpeningEnd = true;
            break;
          }
        }
      }

      if (foundOpeningEnd) break;
      // Prevent excessive searching for opening tag end
      if (i - lineIndex > 20) break;
    }

    if (!foundOpeningEnd) continue;

    const beforeClosing = lines[openingTagEndLine].substring(
      headingStartCol,
      openingTagEndCol,
    );
    const isSelfClosing = /\/>$/.test(beforeClosing.trim());
    if (isSelfClosing) continue;

    // Locate closing tag and collect content
    let closingTagLine = openingTagEndLine;
    let closingTagCol = -1;
    let content = "";
    let foundClosing = false;
    const closingTagRegex = new RegExp(`</${headingLevel}>`, "i");

    for (let i = openingTagEndLine; i < lines.length && !foundClosing; i++) {
      const currentLine = lines[i];
      const searchStart = i === openingTagEndLine ? openingTagEndCol : 0;
      const searchText = currentLine.substring(searchStart);

      const closingMatch = searchText.match(closingTagRegex);
      if (closingMatch) {
        content += searchText.substring(0, closingMatch.index);
        closingTagLine = i;
        closingTagCol =
          searchStart + closingMatch.index! + closingMatch[0].length;
        foundClosing = true;
        break;
      } else {
        content += searchText;
      }

      // Limit search range for closing tag to prevent performance issues
      if (i - openingTagEndLine > 20) break;
    }

    if (!foundClosing) continue;

    const textContent = stripTagsAndNormalise(content);
    const hasIconOrComponent = /<[A-Z][a-zA-Z]*/.test(content);

    let isStylingOnly = TextValidator.appearsToBeStylisticOnly(textContent);

    if (!isStylingOnly && hasIconOrComponent) {
      isStylingOnly = true;
    }

    // Additional heuristics for subheadings
    const isSubHeading = /^h[3-6]$/.test(headingLevel);
    if (
      !isStylingOnly &&
      isSubHeading &&
      textContent.length > 0 &&
      textContent.length <= 60
    ) {
      let followingContent = "";
      const lookAheadLines = 5;

      for (
        let i = closingTagLine;
        i < Math.min(closingTagLine + lookAheadLines, lines.length);
        i++
      ) {
        const nextLine = lines[i];
        followingContent +=
          i === closingTagLine
            ? nextLine.substring(closingTagCol)
            : " " + nextLine;
      }

      const trimmedFollowing = followingContent.trimStart();
      if (/^<p[\s>]/.test(trimmedFollowing)) {
        isStylingOnly = true;
      }

      if (!isStylingOnly) {
        const followingText = stripTagsAndNormalise(followingContent);
        if (followingText.length > 0 && followingText.length <= 20) {
          isStylingOnly = true;
        }
      }
    }

    // Report diagnostic if heading is used for styling only
    if (isStylingOnly) {
      const item = diagnosticsMessages["headingUsedForStyling"];
      const range = new vscode.Range(
        new vscode.Position(headingStartLine, headingStartCol),
        new vscode.Position(closingTagLine, closingTagCol),
      );
      const severity =
        options.severityOverrides?.["headingUsedForStyling"] ??
        severityFromString(
          diagnosticsMessages["headingUsedForStyling"].severity,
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
