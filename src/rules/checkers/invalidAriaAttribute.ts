/**
 * Accessibility Checker - Invalid ARIA attributes and values
 *
 * Purpose:
 * Detects invalid or misused ARIA attributes in JSX/HTML lines.
 * Ensures both attribute names and their assigned values conform
 * to the ARIA specification to maintain accessibility for assistive
 * technologies
 *
 * Detection strategy:
 * 1. Scans a single line for ARIA attributes using regex
 * 2. Flags attributes not recognised as valid ARIA attributes
 * 3. Checks attribute values, including standard string values and
 *    JSX-bound values, against the set of valid values
 * 4. Reports diagnostics highlighting the offending attribute or value,
 *    with suggestions for valid values where available
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import {
  createDiagnostic,
  isValidAriaAttribute,
  isValidAriaValue,
  getValidAriaValues,
  severityFromString,
} from "../utils";

export function checkInvalidAriaAttribute(
  line: string,
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];

  // Check for invalid ARIA attribute names
  const ariaAttrRegex = /aria-([a-z]+)/gi;
  let match: RegExpExecArray | null;
  while ((match = ariaAttrRegex.exec(line))) {
    const fullAttr = match[0].toLowerCase();
    if (!isValidAriaAttribute(fullAttr)) {
      const start = match.index;
      const end = match.index + match[0].length;
      diagnostics.push(
        createDiagnostic(
          "invalidAriaAttribute",
          lineIndex,
          start,
          end,
          options,
        ),
      );
    }
  }

  // Check standard attribute values
  const ariaValueRegex = /(aria-[a-z]+)\s*=\s*["']([^"']+)["']/gi;
  let valueMatch: RegExpExecArray | null;
  while ((valueMatch = ariaValueRegex.exec(line))) {
    const attrName = valueMatch[1].toLowerCase();
    const attrValue = valueMatch[2].toLowerCase();

    if (!isValidAriaValue(attrName, attrValue)) {
      const start = valueMatch.index;
      const end = valueMatch.index + valueMatch[0].length;
      const item = diagnosticsMessages["invalidAriaAttribute"];
      const severity =
        options.severityOverrides?.["invalidAriaAttribute"] ??
        severityFromString(
          diagnosticsMessages["invalidAriaAttribute"].severity,
        );
      const validValues = getValidAriaValues(attrName);
      const message = validValues
        ? `${item.message}: '${attrName}' has invalid value '${attrValue}' (valid: ${validValues.join(", ")})`
        : item.message;

      diagnostics.push(
        Object.assign(
          new vscode.Diagnostic(
            new vscode.Range(lineIndex, start, lineIndex, end),
            message,
            severity,
          ),
          {
            source: "A11y Assistant",
            code: item.criterion,
            tags:
              severity === vscode.DiagnosticSeverity.Error
                ? [vscode.DiagnosticTag.Unnecessary]
                : undefined,
          },
        ),
      );
    }
  }

  // Check JSX-bound attribute values like aria-label={"value"}
  const ariaJsxValueRegex = /(aria-[a-z]+)\s*=\s*\{["']([^"']+)["'][^}]*\}/gi;
  let jsxValueMatch: RegExpExecArray | null;
  while ((jsxValueMatch = ariaJsxValueRegex.exec(line))) {
    const attrName = jsxValueMatch[1].toLowerCase();
    const attrValue = jsxValueMatch[2].toLowerCase();

    if (!isValidAriaValue(attrName, attrValue)) {
      const start = jsxValueMatch.index;
      const end = jsxValueMatch.index + jsxValueMatch[0].length;
      const item = diagnosticsMessages["invalidAriaAttribute"];
      const severity =
        options.severityOverrides?.["invalidAriaAttribute"] ??
        severityFromString(
          diagnosticsMessages["invalidAriaAttribute"].severity,
        );

      const validValues = getValidAriaValues(attrName);
      const message = validValues
        ? `${item.message}: '${attrName}' has invalid value '${attrValue}' (valid: ${validValues.join(", ")})`
        : item.message;

      diagnostics.push(
        Object.assign(
          new vscode.Diagnostic(
            new vscode.Range(lineIndex, start, lineIndex, end),
            message,
            severity,
          ),
          {
            source: "A11y Assistant",
            code: item.criterion,
            tags:
              severity === vscode.DiagnosticSeverity.Error
                ? [vscode.DiagnosticTag.Unnecessary]
                : undefined,
          },
        ),
      );
    }
  }

  return diagnostics;
}
