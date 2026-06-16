/**
 * Accessibility Fixer - Invalid ARIA
 *
 * Purpose:
 * Provides code actions to fix two categories of invalid ARIA usage:
 * - Invalid attribute names (e.g. aria-labeledby, aria-role, arial-label)
 * - Invalid attribute values (e.g. aria-required="yes" instead of "true")
 *
 * The diagnostic message text is used to determine which category applies, since
 * value violations include the attribute name and bad value in a structured format.
 *
 * Fix strategy:
 * 1. Parses the diagnostic message to determine whether this is an attribute name
 *    or attribute value violation
 * 2. For invalid attribute names:
 *    - Offers to remove the attribute entirely
 *    - Offers to rename it to the correct spelling if a known correction exists
 * 3. For invalid attribute values:
 *    - Offers to swap in each valid value for the attribute (one action per valid value)
 *    - Offers to remove the attribute entirely
 * 4. All replacements handle both HTML-style ("value") and JSX-style ({value}) syntax
 */

import * as vscode from "vscode";
import { getValidAriaValues } from "../utils";

export function createInvalidAriaActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const line = document.lineAt(diagnostic.range.start.line);
  const lineText = line.text;
  const message = diagnostic.message;

  // Parses the diagnostic message to detect invalid value violations, which are
  // structured as: "aria-attrname has invalid value 'badvalue'"
  const invalidValueMatch = message.match(
    /:\s*'([^']+)'\s+has invalid value\s+'([^']+)'/,
  );
  const isAttrDiagnostic = !invalidValueMatch;

  // Case 1 - Invalid attribute name (e.g. aria-labeledby, aria-role, arial-label)
  if (isAttrDiagnostic) {
    const rangeText = lineText.slice(
      diagnostic.range.start.character,
      diagnostic.range.end.character,
    );
    const attrNameMatch = rangeText.match(/\b(aria-[\w-]+)\b/i);
    const invalidAttr = attrNameMatch ? attrNameMatch[1] : rangeText.trim();

    if (!invalidAttr) {
      return actions;
    }

    const escapedAttr = invalidAttr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Action 1 - Remove the invalid attribute entirely
    const removeAction = new vscode.CodeAction(
      `Remove invalid ARIA attribute "${invalidAttr}"`,
      vscode.CodeActionKind.QuickFix,
    );
    removeAction.diagnostics = [diagnostic];
    removeAction.isPreferred = true;
    removeAction.edit = new vscode.WorkspaceEdit();

    // Matches both HTML-style ("...") and JSX-style ({...}) attribute value syntax
    const attrPattern = new RegExp(
      `\\s*${escapedAttr}\\s*=\\s*(?:["'][^"']*["']|\\{[^}]*\\})`,
      "gi",
    );
    const newLineText = lineText.replace(attrPattern, "");

    removeAction.edit.replace(document.uri, line.range, newLineText);
    actions.push(removeAction);

    // Action 2 - Rename to the correct attribute name (known typos only)
    const corrections: { [key: string]: string } = {
      "aria-labeledby": "aria-labelledby",
      "aria-labelled": "aria-labelledby",
      "aria-describeby": "aria-describedby",
      "aria-role": "role",
      "aria-hide": "aria-hidden",
      "aria-disable": "aria-disabled",
      "aria-require": "aria-required",
      "arial-label": "aria-label",
      "area-label": "aria-label",
    };

    const correction = corrections[invalidAttr.toLowerCase()];
    if (correction) {
      const correctAction = new vscode.CodeAction(
        `Rename attribute: "${invalidAttr}" → "${correction}"`,
        vscode.CodeActionKind.QuickFix,
      );
      correctAction.diagnostics = [diagnostic];
      correctAction.edit = new vscode.WorkspaceEdit();

      const newText = lineText.replace(
        new RegExp(`(?<=[\\s<])${escapedAttr}(?=[\\s=/>])`, "gi"),
        correction,
      );

      correctAction.edit.replace(document.uri, line.range, newText);
      actions.push(correctAction);
    }

    // Case 2 - Invalid attribute value (e.g. aria-required="yes")
  } else if (invalidValueMatch) {
    const attrName = invalidValueMatch[1];
    const invalidValue = invalidValueMatch[2];

    const validValues = getValidAriaValues(attrName);

    // Action 1 - Swap in each valid value as a separate action so the user can
    // choose the semantically correct one for their context
    if (validValues) {
      validValues.forEach((validValue, index) => {
        const fixAction = new vscode.CodeAction(
          `Change ${attrName} to "${validValue}"`,
          vscode.CodeActionKind.QuickFix,
        );
        fixAction.diagnostics = [diagnostic];
        if (index === 0) fixAction.isPreferred = true;
        fixAction.edit = new vscode.WorkspaceEdit();

        // Handles three value syntaxes:
        //   1. attr="value"                  - plain HTML string
        //   2. attr={"value"}                - JSX string expression
        //   3. attr={"value" as SomeType}    - JSX string with type cast
        const escapedInvalidValue = invalidValue.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&",
        );
        const attrPattern = new RegExp(
          `(${attrName}\\s*=\\s*)(?:` +
            `(["'])${escapedInvalidValue}\\2` +
            `|` +
            `\\{["']${escapedInvalidValue}["'](?:\\s+as\\s+[^}]*)?\\}` +
            `)`,
          "gi",
        );

        // Always writes back as a plain string - cleanest and most consistent output
        const newLineText = lineText.replace(attrPattern, (_match, prefix) => {
          return `${prefix}"${validValue}"`;
        });

        fixAction.edit.replace(document.uri, line.range, newLineText);
        actions.push(fixAction);
      });
    }

    // Action 2 - Remove the attribute entirely if none of the valid values are appropriate
    const removeAction = new vscode.CodeAction(
      `Remove ${attrName} attribute`,
      vscode.CodeActionKind.QuickFix,
    );
    removeAction.diagnostics = [diagnostic];
    removeAction.edit = new vscode.WorkspaceEdit();

    // Matches both HTML-style and JSX-style (including type casts) attribute values
    const attrPattern = new RegExp(
      `\\s*${attrName}\\s*=\\s*(?:["'][^"']*["']|\\{[^}]*\\})`,
      "gi",
    );
    const newLineText = lineText.replace(attrPattern, "");

    removeAction.edit.replace(document.uri, line.range, newLineText);
    actions.push(removeAction);
  }

  return actions;
}
