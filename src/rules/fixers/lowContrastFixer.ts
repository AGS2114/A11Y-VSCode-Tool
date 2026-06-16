/**
 * Accessibility Fixer - Low Contrast
 *
 * Purpose:
 * Provides code actions to fix text and background colour combinations that fail
 * WCAG contrast requirements. Low contrast makes text unreadable for users with
 * low vision, colour blindness, or those viewing screens in bright environments.
 *
 * Fix strategy:
 * 1. Extracts foreground (text) and background colour values from the flagged line
 *    and surrounding lines using colour extraction utilities
 * 2. If colours cannot be parsed, falls back to offering TODO comment insertions
 *    so the issue is at least flagged for manual review
 * 3. If both colours are parsed successfully, calculates the current contrast ratio
 *    and computes adjusted colours that pass WCAG AA (4.5:1) and AAA (7:1) thresholds
 * 4. Offers four colour-fix actions (AA and AAA variants for both foreground and background)
 *    and two TODO comment actions (JSX and CSS flavours) for cases where the auto-fix
 *    is not appropriate
 */

import * as vscode from "vscode";
import {
  parseColor,
  calculateLuminance,
  calculateContrastRatio,
  adjustColorForContrast,
  extractColorFromLine,
  extractColorLineFromBlock,
  describeColor,
} from "../utils";

// WCAG contrast thresholds for normal text
const WCAG_AA = 4.5;
const WCAG_AAA = 7.0;

export function createContrastActions(
  document: vscode.TextDocument,
  diagnostic: vscode.Diagnostic,
): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];

  const diagnosticLine = diagnostic.range.start.line;
  const line = document.lineAt(diagnosticLine);
  const lineText = line.text;

  const allLines = Array.from(
    { length: document.lineCount },
    (_, i) => document.lineAt(i).text,
  );

  const toMatch = (value: string | null, lineIndex: number) =>
    value !== null ? { value, lineIndex } : null;

  // Strategy 1: JSX inline style object on the flagged line
  const styleContentMatch = lineText.match(
    /style\s*=\s*\{\{([^}]*)\}\}|style\s*=\s*\{\{([\s\S]*?)\}\}/,
  );
  const styleContent = styleContentMatch
    ? (styleContentMatch[1] ?? styleContentMatch[2] ?? "")
    : "";

  const jsxFgMatch = styleContent.match(/color:\s*["']([^"']+)["']/);
  const jsxBgMatch = styleContent.match(/backgroundColor:\s*["']([^"']+)["']/);

  // Strategy 2: CSS bare declarations (color: #hex; / background-color: #hex;)
  // Search surrounding lines for the background within the same CSS rule
  const cssFgMatch = lineText.match(/(?<![-\w])color:\s*([^;}"',\s]+)/i);
  let cssBgValue: string | null = null;
  if (cssFgMatch) {
    // Walk nearby lines to find background within the same CSS block
    for (
      let i = Math.max(0, diagnosticLine - 15);
      i <= Math.min(allLines.length - 1, diagnosticLine + 15);
      i++
    ) {
      const bgLineMatch = allLines[i].match(
        /(?<![-\w])background(?:-color)?:\s*([^;}"',\s]+)/i,
      );
      if (bgLineMatch) {
        cssBgValue = bgLineMatch[1].trim();
        break;
      }
      if (i !== diagnosticLine && /[{}]/.test(allLines[i])) break;
    }
  }

  // Strategy 3: Fall back to the generic utility functions for any other format
  const fgMatch =
    (jsxFgMatch ? toMatch(jsxFgMatch[1], diagnosticLine) : null) ??
    (cssFgMatch ? toMatch(cssFgMatch[1], diagnosticLine) : null) ??
    toMatch(extractColorFromLine(lineText, "color"), diagnosticLine) ??
    extractColorLineFromBlock(allLines, diagnosticLine, "color");

  const bgMatch =
    (jsxBgMatch ? toMatch(jsxBgMatch[1], diagnosticLine) : null) ??
    (cssBgValue ? toMatch(cssBgValue, diagnosticLine) : null) ??
    toMatch(
      extractColorFromLine(lineText, "backgroundColor"),
      diagnosticLine,
    ) ??
    toMatch(
      extractColorFromLine(lineText, "background-color"),
      diagnosticLine,
    ) ??
    toMatch(extractColorFromLine(lineText, "background"), diagnosticLine) ??
    extractColorLineFromBlock(allLines, diagnosticLine, "backgroundColor") ??
    extractColorLineFromBlock(allLines, diagnosticLine, "background-color") ??
    extractColorLineFromBlock(allLines, diagnosticLine, "background");

  const fgColorStr = fgMatch?.value ?? null;
  // The JSX checker defaults to #ffffff when no background colour is declared.
  // Mirror that here so the fixer doesn't fall through to the TODO path when
  // the background is simply omitted from the style object.
  const isJSXFile =
    document.fileName.endsWith(".tsx") ||
    document.fileName.endsWith(".jsx") ||
    document.fileName.endsWith(".ts");
  const bgColorStr =
    bgMatch?.value ?? (isJSXFile && fgColorStr ? "#ffffff" : null);

  // Fallback path - if either colour cannot be extracted, offer TODO comment
  // actions so the developer is still prompted to address the issue manually
  if (!fgColorStr || !bgColorStr) {
    const indent = lineText.match(/^\s*/)?.[0] ?? "";
    const fallbackTodoText =
      "TODO: Fix low contrast \u2014 ensure text meets WCAG AA (4.5:1)";

    const genericJSXAction = new vscode.CodeAction(
      "Add JSX TODO comment {/* ... */} \u2014 colors not fully parseable",
      vscode.CodeActionKind.QuickFix,
    );
    genericJSXAction.diagnostics = [diagnostic];
    genericJSXAction.edit = new vscode.WorkspaceEdit();
    genericJSXAction.edit.insert(
      document.uri,
      new vscode.Position(diagnosticLine, 0),
      `${indent}{/* ${fallbackTodoText} */}\n`,
    );
    actions.push(genericJSXAction);

    const genericCSSAction = new vscode.CodeAction(
      "Add CSS TODO comment /* ... */ \u2014 colors not fully parseable",
      vscode.CodeActionKind.QuickFix,
    );
    genericCSSAction.diagnostics = [diagnostic];
    genericCSSAction.edit = new vscode.WorkspaceEdit();
    genericCSSAction.edit.insert(
      document.uri,
      new vscode.Position(diagnosticLine, 0),
      `${indent}/* ${fallbackTodoText} */\n`,
    );
    actions.push(genericCSSAction);
    return actions;
  }

  // Parses both colours to RGB so luminance and contrast ratio can be calculated
  const fgColor = parseColor(fgColorStr);
  const bgColor = parseColor(bgColorStr);

  if (!fgColor || !bgColor) return actions;

  const fgLum = calculateLuminance(fgColor.r, fgColor.g, fgColor.b);
  const bgLum = calculateLuminance(bgColor.r, bgColor.g, bgColor.b);
  const currentRatio = calculateContrastRatio(fgLum, bgLum);

  // Computes adjusted colour values that reach the target threshold while staying
  // as close as possible to the original hue
  const aaFg = adjustColorForContrast(fgColor, bgColor, WCAG_AA);
  const aaaBg = adjustColorForContrast(bgColor, fgColor, WCAG_AA);
  const aaaFg = adjustColorForContrast(fgColor, bgColor, WCAG_AAA);
  const aaaBgAAA = adjustColorForContrast(bgColor, fgColor, WCAG_AAA);

  const fgLine = document.lineAt(fgMatch!.lineIndex);
  const bgLine = document.lineAt(bgMatch!.lineIndex);
  const fgLineText = fgLine.text;
  const bgLineText = bgLine.text;

  // Action 1 - Fix foreground colour to meet WCAG AA (4.5:1)
  const fixFgAA = new vscode.CodeAction(
    `Set text color to ${describeColor(aaFg.hex)} - AA ✓ (${aaFg.ratio.toFixed(2)}:1, was ${currentRatio.toFixed(2)}:1)`,
    vscode.CodeActionKind.QuickFix,
  );
  fixFgAA.diagnostics = [diagnostic];
  fixFgAA.isPreferred = true;
  fixFgAA.edit = new vscode.WorkspaceEdit();

  // Regex targets `color:` only — the negative lookbehind prevents it from
  // accidentally matching `background-color:` or `border-color:`.
  // The value pattern covers: #hex, rgb/hsl functions, named colours, and
  // quoted strings, with or without surrounding quotes.
  const fgColorValueRe =
    /(?<![-\w])color:\s*["']?(?:#[\da-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)|[\w-]+)["']?/;

  const fixedFgLineAA = fgLineText.replace(
    fgColorValueRe,
    `color: "${aaFg.hex}"`,
  );
  fixFgAA.edit.replace(document.uri, fgLine.range, fixedFgLineAA);
  actions.push(fixFgAA);

  // Action 2 - Fix foreground colour to meet WCAG AAA (7:1)
  const fixFgAAA = new vscode.CodeAction(
    `Set text color to ${describeColor(aaaFg.hex)} - AAA ✓ (${aaaFg.ratio.toFixed(2)}:1, was ${currentRatio.toFixed(2)}:1)`,
    vscode.CodeActionKind.QuickFix,
  );
  fixFgAAA.diagnostics = [diagnostic];
  fixFgAAA.edit = new vscode.WorkspaceEdit();

  const fixedFgLineAAA = fgLineText.replace(
    fgColorValueRe,
    `color: "${aaaFg.hex}"`,
  );
  fixFgAAA.edit.replace(document.uri, fgLine.range, fixedFgLineAAA);
  actions.push(fixFgAAA);

  // Action 3 - Fix background colour to meet WCAG AA (4.5:1)
  // Handles all three background property variants: backgroundColor, background-color, background
  const fixBgAA = new vscode.CodeAction(
    `Set background to ${describeColor(aaaBg.hex)} - AA ✓ (${aaaBg.ratio.toFixed(2)}:1, was ${currentRatio.toFixed(2)}:1)`,
    vscode.CodeActionKind.QuickFix,
  );
  fixBgAA.diagnostics = [diagnostic];
  fixBgAA.edit = new vscode.WorkspaceEdit();

  // Separate regexes for each background property variant so they never
  // cross-match each other (e.g. `background:` must not alter `background-color:`).
  const bgColorValuePattern = `(?:#[\\da-fA-F]{3,8}|rgba?\\([^)]+\\)|hsla?\\([^)]+\\)|[\\w-]+)`;
  const bgColorRe = new RegExp(
    `(\\bbackground-color:\\s*["']?)${bgColorValuePattern}(["']?)`,
    "i",
  );
  const bgShorthandRe = new RegExp(
    `(\\bbackground:\\s*["']?)${bgColorValuePattern}(["']?)`,
    "i",
  );
  const bgCamelRe = new RegExp(
    `(\\bbackgroundColor:\\s*["']?)${bgColorValuePattern}(["']?)`,
    "i",
  );

  const applyBgReplacement = (text: string, hex: string): string =>
    text
      .replace(bgCamelRe, `$1${hex}$3`)
      .replace(bgColorRe, `$1${hex}$3`)
      .replace(bgShorthandRe, `$1${hex}$3`);

  const fixedBgLineAA = applyBgReplacement(bgLineText, aaaBg.hex);
  fixBgAA.edit.replace(document.uri, bgLine.range, fixedBgLineAA);
  actions.push(fixBgAA);

  // Action 4 - Fix background colour to meet WCAG AAA (7:1)
  const fixBgAAA = new vscode.CodeAction(
    `Set background to ${describeColor(aaaBgAAA.hex)} - AAA ✓ (${aaaBgAAA.ratio.toFixed(2)}:1, was ${currentRatio.toFixed(2)}:1)`,
    vscode.CodeActionKind.QuickFix,
  );
  fixBgAAA.diagnostics = [diagnostic];
  fixBgAAA.edit = new vscode.WorkspaceEdit();

  const fixedBgLineAAA = applyBgReplacement(bgLineText, aaaBgAAA.hex);

  fixBgAAA.edit.replace(document.uri, bgLine.range, fixedBgLineAAA);
  actions.push(fixBgAAA);

  // Actions 5 & 6 - Add a TODO comment with the current contrast ratio so the
  // developer has the context they need when reviewing the issue manually
  const indent = lineText.match(/^\s*/)?.[0] ?? "";
  const todoText =
    `TODO: Low contrast ${currentRatio.toFixed(2)}:1` +
    ` \u2014 WCAG AA requires 4.5:1, AAA requires 7:1`;

  const addJSXCommentAction = new vscode.CodeAction(
    `Add JSX TODO comment {/* ... */} \u2014 ratio ${currentRatio.toFixed(2)}:1`,
    vscode.CodeActionKind.QuickFix,
  );
  addJSXCommentAction.diagnostics = [diagnostic];
  addJSXCommentAction.edit = new vscode.WorkspaceEdit();
  addJSXCommentAction.edit.insert(
    document.uri,
    new vscode.Position(diagnosticLine, 0),
    `${indent}{/* ${todoText} */}\n`,
  );
  actions.push(addJSXCommentAction);

  const addCSSCommentAction = new vscode.CodeAction(
    `Add CSS TODO comment /* ... */ \u2014 ratio ${currentRatio.toFixed(2)}:1`,
    vscode.CodeActionKind.QuickFix,
  );
  addCSSCommentAction.diagnostics = [diagnostic];
  addCSSCommentAction.edit = new vscode.WorkspaceEdit();
  addCSSCommentAction.edit.insert(
    document.uri,
    new vscode.Position(diagnosticLine, 0),
    `${indent}/* ${todoText} */\n`,
  );
  actions.push(addCSSCommentAction);

  return actions;
}
