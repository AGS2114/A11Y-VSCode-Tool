/**
 * Accessibility Checker - Submit Button Outside Form
 *
 * Purpose:
 * Detects `button` or `input[type="submit"]` elements that are not nested
 * within a `<form>` element. Submit buttons outside forms are inaccessible
 * to assistive technologies and break expected form submission behaviour
 *
 * Detection strategy:
 * 1. Identifies `<button>` or `<input>` elements on the current line
 * 2. Checks if the element has type="submit"
 * 3. Searches upward in the document to see if it is inside a `<form>`
 * 4. For non-self-closing buttons, finds the closing `</button>` tag
 * 5. Creates a diagnostic covering the full element if it is outside a form
 * 6. Uses default severity, with optional overrides
 */

import * as vscode from "vscode";
import { diagnosticsMessages } from "../../diagnosticsMessages";
import { A11yCheckOptions } from "../types";
import { ElementPatterns, AttributePatterns, TagParser } from "../patterns";
import { createDiagnostic } from "../utils";

export function checkSubmitButtonOutsideForm(
  lines: string[],
  lineIndex: number,
  options: A11yCheckOptions,
): vscode.Diagnostic[] {
  const diagnostics: vscode.Diagnostic[] = [];
  const line = lines[lineIndex];

  const buttonMatch = line.match(ElementPatterns.BUTTON);
  const inputMatch = line.match(ElementPatterns.INPUT);

  if (!buttonMatch && !inputMatch) {
    return diagnostics;
  }

  const elementType = buttonMatch ? "button" : "input";

  let openingTag = line;
  let openingEndLine = lineIndex;

  if (!AttributePatterns.CLOSING_BRACKET.test(line)) {
    for (let i = lineIndex + 1; i < lines.length; i++) {
      openingTag += "\n" + lines[i];
      openingEndLine = i;
      if (AttributePatterns.CLOSING_BRACKET.test(lines[i])) break;
    }
  }

  if (!AttributePatterns.TYPE_SUBMIT.test(openingTag)) {
    return diagnostics;
  }

  let insideForm = false;

  for (let i = lineIndex - 1; i >= 0; i--) {
    const currentLine = lines[i];

    if (ElementPatterns.FORM_CLOSE.test(currentLine)) {
      break;
    }
    if (ElementPatterns.FORM.test(currentLine)) {
      insideForm = true;
      break;
    }
  }

  if (insideForm) {
    return diagnostics;
  }

  let endLine = openingEndLine;

  const isSelfClosing =
    TagParser.isSelfClosing(openingTag) || elementType === "input";

  if (!isSelfClosing && elementType === "button") {
    endLine = TagParser.findClosingTag(
      lines,
      lineIndex,
      "button",
      ElementPatterns.BUTTON,
      ElementPatterns.BUTTON_CLOSE,
    );
  }

  const diagnostic = createDiagnostic(
    "submitButtonOutsideForm",
    lineIndex,
    0,
    lines[endLine].length,
    options,
  );

  diagnostic.range = new vscode.Range(
    lineIndex,
    0,
    endLine,
    lines[endLine].length,
  );

  diagnostics.push(diagnostic);

  return diagnostics;
}
