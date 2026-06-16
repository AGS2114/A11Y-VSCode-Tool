/**
 * Accessibility Checker - Missing Autocomplete
 *
 * Purpose:
 * Detects <input> and <textarea> fields that likely collect personal data
 * but are missing the `autocomplete` attribute, which helps assistive technologies
 * and browser autofill
 *
 * Detection strategy:
 * 1. Finds input or textarea elements
 * 2. Extracts full opening tag
 * 3. Determines type, name, and id of field
 * 4. Checks if autocomplete attribute is missing
 * 5. Flags fields that collect personal data or match known textarea patterns
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import {
  AttributePatterns,
  AttributeExtractor,
  InputValidator,
  TagParser,
} from "../patterns";
import { severityFromString } from "../utils";

// Matches start of input or textarea elements
const FIELD_TAG_START = /<(input|textarea)\b/i;

// Common textarea fields that likely contain personal data
const TEXTAREA_PERSONAL_DATA_PATTERNS: RegExp[] = [
  /bio|about/i,
  /description/i,
  /summary/i,
  /notes?/i,
  /message/i,
  /comment/i,
  /feedback/i,
];

export function checkMissingAutocomplete(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const currentLine = lines[lineIndex];
  if (!FIELD_TAG_START.test(currentLine)) return diagnostics;

  const inputStartLine = lineIndex;
  const inputStartCol = currentLine.search(FIELD_TAG_START);
  const isTextarea = /<textarea\b/i.test(currentLine.substring(inputStartCol));

  // Extract full opening tag (handles multi-line tags)
  const openingTag = TagParser.extractOpeningTag(
    lines,
    inputStartLine,
    inputStartCol,
  );
  if (!openingTag.found) return diagnostics;

  const tagContent = openingTag.tag;

  // Get field attributes
  const inputType = AttributeExtractor.getType(tagContent) || "text";
  const inputName = AttributeExtractor.getName(tagContent);
  const inputId = AttributeExtractor.getId(tagContent);

  const hasAutocomplete = AttributePatterns.AUTOCOMPLETE.test(tagContent);

  if (hasAutocomplete) return diagnostics;

  const nameId = (inputName + " " + inputId).toLowerCase();
  const matchesTextareaPattern =
    isTextarea && TEXTAREA_PERSONAL_DATA_PATTERNS.some((p) => p.test(nameId));

  // Only flag if field collects personal data or matches known textarea patterns
  if (
    InputValidator.collectsPersonalData(inputType, inputName, inputId) ||
    matchesTextareaPattern
  ) {
    const range = new vscode.Range(
      inputStartLine,
      inputStartCol,
      openingTag.endLine,
      openingTag.endCol,
    );

    const severity =
      options.severityOverrides?.["missingAutocomplete"] ??
      severityFromString(diagnosticsMessages["missingAutocomplete"].severity);

    const diagnostic = new vscode.Diagnostic(
      range,
      diagnosticsMessages.missingAutocomplete.message,
      severity,
    );

    diagnostic.code = "missingAutocomplete";
    diagnostic.source = "A11y Assistant";
    diagnostics.push(diagnostic);
  }

  return diagnostics;
}
