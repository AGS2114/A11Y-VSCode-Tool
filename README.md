# A11y Assistant

> A development-time accessibility linter and auto-fixer for VS Code. Detects WCAG 2.2 violations in HTML, TSX, and JSX files as you write code - with one-click fixes, rich tooltips, a statistics dashboard, and bulk fix-all support.

---

## Table of Contents

1. [Overview](#overview)
2. [Installation](#installation)
3. [Getting Started](#getting-started)
4. [How It Works](#how-it-works)
5. [Rules Reference](#rules-reference)
   - [Images & Media](#images--media)
   - [Forms](#forms)
   - [ARIA & Semantics](#aria--semantics)
   - [Visual Design](#visual-design)
   - [Navigation](#navigation)
   - [Interactive Elements](#interactive-elements)
   - [Keyboard Navigation](#keyboard-navigation)
   - [Document Structure](#document-structure)
   - [Semantic HTML](#semantic-html)
   - [Tables & Data](#tables--data)
6. [Auto-Fix System](#auto-fix-system)
7. [Commands](#commands)
8. [Keyboard Shortcuts](#keyboard-shortcuts)
9. [Configuration](#configuration)
10. [User Interface](#user-interface)
    - [Inline Diagnostics](#inline-diagnostics)
    - [Hover Tooltips](#hover-tooltips)
    - [Statistics Dashboard](#statistics-dashboard)
    - [Settings Panel](#settings-panel)
11. [Architecture](#architecture)
12. [Supported File Types](#supported-file-types)
13. [WCAG Coverage](#wcag-coverage)

---

## Overview

A11y Assistant brings accessibility checking directly into your editor. Rather than discovering violations during a separate audit, you see them the moment you write the code - underlined in place, explained in a tooltip, and fixable with a single click.

The extension covers **29 accessibility rules** across images, forms, ARIA usage, colour contrast, heading structure, keyboard navigation, semantic HTML, and more. Every rule maps to a specific WCAG 2.2 success criterion, and each diagnostic comes with a human-readable explanation, a severity level, and one or more auto-fix options.

---

## Installation

### From Source

```bash
git clone https://github.com/yourusername/vscode-a11y-assistant.git
cd vscode-a11y-assistant
npm install
npm run compile
```

Then press `F5` in VS Code to launch the Extension Development Host with the extension loaded.

### Development Workflow

| Command           | Description                             |
| ----------------- | --------------------------------------- |
| `npm run compile` | One-time TypeScript compilation         |
| `npm run watch`   | Recompile automatically on file changes |

---

## Getting Started

1. Open any `.tsx`, `.jsx`, or `.html` file in your workspace.
2. Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) and run **A11y: Enable Accessibility Assistant**.
3. Accessibility violations appear immediately as coloured underlines in the editor and entries in the **Problems** panel (`Ctrl+Shift+M`).
4. Hover over any underlined element to see a tooltip explaining the violation, the WCAG criterion it maps to, and an **Apply auto-fix** link.
5. To fix every issue in the current file at once, run **A11y: [Fix All Issues in File]**.

![Command Palette showing A11y commands](src/img/commandPalette.png)

---

## How It Works

### Checker Pipeline

When a file is opened, saved, or changed, the extension calls `runA11yCheck` with the file's source text. The pipeline has two phases:

**1. Comment stripping** -
All JS line comments (`// ...`), block comments (`/* ... */`), HTML comments (`<!-- ... -->`), and JSX expression comments (`{/* ... */}`) are stripped before any rule runs. This prevents false positives on commented-out code while preserving line indices for accurate diagnostic positions.

**2. Rule execution**:

- **Document-level rules** - (heading hierarchy, duplicate IDs, missing landmarks, etc.) run once on the full stripped text.
- **Line-by-line rules** - (missing alt, missing role, low contrast, etc.) are processed in chunks of 100 lines to avoid blocking the event loop on large files.

Results are deduplicated by `message + line` before being stored in VS Code's `DiagnosticCollection`.

### Fixer Pipeline

Every rule has a corresponding fixer registered in `autoFixes.tsx`. When a user invokes a quick fix (lightbulb, command, or `fixAllInFile`), the fixer receives the document and the diagnostic range and returns one or more `vscode.CodeAction` objects containing `WorkspaceEdit` instances that apply the change.

The `fixAllInFile` command uses a **multi-pass sequential approach**: it applies one fix per pass, re-runs the checker after each edit to get fresh line numbers, and repeats until no diagnostics remain or a safety limit of 50 passes is reached.

---

## Rules Reference

The table below lists every rule, its default severity, and its WCAG mapping. Full explanations follow in each section.

| Rule Key                  | Message                                           | Severity    | WCAG Criterion               |
| ------------------------- | ------------------------------------------------- | ----------- | ---------------------------- |
| `missingAlt`              | Image missing alt or aria-label                   | **Error**   | 1.1.1 Non-text Content       |
| `videoWithoutCaptions`    | Video missing captions track                      | **Error**   | 1.2.2 Captions               |
| `unlabelledInput`         | Input missing accessible label                    | **Error**   | 4.1.2 Name, Role, Value      |
| `missingFormLabel`        | Form control missing label association            | **Error**   | 3.3.2 Labels or Instructions |
| `emptyButton`             | Button has no accessible text                     | **Error**   | 4.1.2 Name, Role, Value      |
| `missingLinkText`         | Link has no accessible text                       | **Error**   | 2.4.4 Link Purpose           |
| `duplicateId`             | Duplicate ID attribute detected                   | **Error**   | 4.1.1 Parsing                |
| `missingLangAttribute`    | HTML element missing lang attribute               | **Error**   | 3.1.1 Language of Page       |
| `multipleMainLandmarks`   | Multiple main landmarks detected                  | **Error**   | 1.3.1 Info and Relationships |
| `listItemOutsideList`     | List item must be inside ul, ol, or menu          | **Error**   | 4.1.1 Parsing                |
| `emptyHeading`            | Heading element is empty                          | **Error**   | 1.3.1 Info and Relationships |
| `missingPageTitle`        | Page missing descriptive title                    | **Error**   | 2.4.2 Page Titled            |
| `missingRole`             | Interactive element missing ARIA role             | **Warning** | 4.1.2 Name, Role, Value      |
| `lowContrast`             | Possible low colour contrast                      | **Warning** | 1.4.3 Contrast Minimum       |
| `missingTableHeaders`     | Table missing header cells                        | **Warning** | 1.3.1 Info and Relationships |
| `invalidAriaAttribute`    | Invalid or misspelled ARIA attribute              | **Warning** | 4.1.2 Name, Role, Value      |
| `poorHeadingHierarchy`    | Heading hierarchy skip detected                   | **Warning** | 1.3.1 Info and Relationships |
| `missingMainLandmark`     | Page missing main landmark                        | **Warning** | 2.4.1 Bypass Blocks          |
| `anchorWithoutHref`       | Anchor without href should be a button            | **Warning** | 4.1.2 Name, Role, Value      |
| `positiveTabindex`        | Positive tabindex can disrupt keyboard navigation | **Warning** | 2.4.3 Focus Order            |
| `missingFocusIndicator`   | Focus outline removed without visible alternative | **Warning** | 2.4.7 Focus Visible          |
| `missingAriaExpanded`     | Expandable element should have aria-expanded      | **Warning** | 4.1.2 Name, Role, Value      |
| `submitButtonOutsideForm` | Submit button should be inside a form             | **Warning** | 1.3.1 Info and Relationships |
| `missingAutocomplete`     | Input missing autocomplete attribute              | **Warning** | 1.3.5 Identify Input Purpose |
| `missingSkipLink`         | Page missing skip navigation link                 | Info        | 2.4.1 Bypass Blocks          |
| `nonSemanticContainer`    | Consider using semantic HTML                      | Info        | 1.3.1 Info and Relationships |
| `missingNavLandmark`      | Navigation list should use `<nav>`                | Info        | 1.3.1 Info and Relationships |
| `redundantAriaRole`       | Redundant ARIA role                               | Info        | ARIA 2.1 No bad ARIA         |
| `headingUsedForStyling`   | Heading may be used for styling                   | Info        | 1.3.1 Info and Relationships |

---

### Images & Media

#### `missingAlt` - Image missing alt or aria-label

**Severity:** Error | **WCAG:** 1.1.1 Non-text Content

Every `<img>` element must have either an `alt` attribute, an `aria-label`, or `aria-hidden="true"`. Screen readers announce the alt text in place of the image. Whitespace-only alt values (e.g. `alt="   "`) are treated the same as missing alt.

```tsx
// BAD
<img src="hero.jpg" />
<img src="hero.jpg" alt="   " />

// GOOD
<img src="hero.jpg" alt="Team working at desks" />
<img src="decorative-divider.svg" alt="" />         {/* decorative */}
<img src="icon.svg" aria-hidden="true" />           {/* hidden from AT */}
```

**Available fixes:**

- Add contextually guessed alt text (e.g. `alt="Stock photo"` for Unsplash URLs)
- Add `alt=""` (mark as decorative)
- Add `aria-label="..."` instead of alt
- Add `aria-hidden="true"` to hide from screen readers entirely

---

#### `videoWithoutCaptions` - Video missing captions track

**Severity:** Error | **WCAG:** 1.2.2 Captions (Prerecorded)

`<video>` elements must include a `<track kind="captions">` child element to provide captions for deaf and hard-of-hearing users.

```html
<!-- BAD -->
<video src="intro.mp4" controls></video>

<!-- GOOD -->
<video src="intro.mp4" controls>
  <track kind="captions" src="intro.vtt" srclang="en" label="English" />
</video>
```

---

### Forms

#### `unlabelledInput` - Input missing accessible label

**Severity:** Error | **WCAG:** 4.1.2 Name, Role, Value

Every `<input>` must have one of: an `aria-label`, an `aria-labelledby` pointing to a visible label, or an `id` that pairs it with a `<label for="...">` element.

```tsx
// BAD
<input type="email" placeholder="Email" />

// GOOD
<label htmlFor="email">Email address</label>
<input type="email" id="email" />

// GOOD (also valid)
<input type="email" aria-label="Email address" />
```

**Available fixes:** Add `aria-label`, add `aria-labelledby`, or wrap with a `<label>`.

---

#### `missingFormLabel` - Form control missing label association

**Severity:** Error | **WCAG:** 3.3.2 Labels or Instructions

`<select>` and `<textarea>` elements require the same label association as `<input>` elements.

---

#### `missingAutocomplete` - Input missing autocomplete attribute

**Severity:** Warning | **WCAG:** 1.3.5 Identify Input Purpose

Input fields that collect personal data (name, email, phone, address, password, etc.) must include an `autocomplete` attribute. This helps users with cognitive disabilities and motor impairments fill forms using browser autofill.

```tsx
// BAD
<input type="email" name="user-email" />

// GOOD
<input type="email" name="user-email" autoComplete="email" />
```

**Available fixes:** Insert the appropriate `autocomplete` value inferred from the input's `type`, `name`, and `id`.

---

#### `submitButtonOutsideForm` - Submit button outside form

**Severity:** Warning | **WCAG:** 1.3.1 Info and Relationships

Buttons with `type="submit"` should sit inside a `<form>` element. Orphaned submit buttons cannot be submitted via keyboard and break the semantic relationship between form controls.

---

### ARIA & Semantics

#### `missingRole` - Interactive element missing ARIA role

**Severity:** Warning | **WCAG:** 4.1.2 Name, Role, Value

Non-semantic elements (`<div>`, `<span>`, etc.) that have interactive event handlers (`onClick`, `onChange`, etc.) must declare an explicit ARIA role so assistive technologies can announce their purpose. Natively semantic elements (`<button>`, `<a>`, `<input>`, etc.) are never flagged - they already carry implicit roles.

```tsx
// BAD
<div onClick={handleDismiss}>X</div>

// GOOD: add role
<div role="button" tabIndex={0} onClick={handleDismiss}>X</div>

// BETTER: use a semantic element
<button onClick={handleDismiss}>X</button>
```

**Available fixes:**

- Add `role="button"` (or inferred role based on handlers)
- Add `role` + `tabIndex` for keyboard focusability
- Add `role` + `tabIndex` + `onKeyDown` for full keyboard activation
- Convert `<div>` / `<span>` to `<button>` (recommended)

---

#### `invalidAriaAttribute` - Invalid or misspelled ARIA attribute

**Severity:** Warning | **WCAG:** 4.1.2 Name, Role, Value

Only valid ARIA attributes defined in the ARIA specification should be used. Typos like `aria-labelled` (should be `aria-labelledby`) or unsupported values like `aria-live="aggressive"` (valid values are `off`, `polite`, `assertive`) are silently ignored by assistive technologies.

```tsx
// BAD
<div aria-live="aggressive">...</div>
<input aria-labelled="my-label" />

// GOOD
<div aria-live="assertive">...</div>
<input aria-labelledby="my-label" />
```

---

#### `redundantAriaRole` - Redundant ARIA role

**Severity:** Info | **ARIA spec:** No ARIA is better than bad ARIA

Adding an explicit ARIA role that duplicates the element's native semantics is unnecessary and can cause unexpected behaviour in some assistive technologies.

```tsx
// BAD: <button> already has role="button" implicitly
<button role="button">Submit</button>

// GOOD
<button>Submit</button>
```

**Available fix:** Remove the redundant `role` attribute.

---

#### `missingAriaExpanded` - Expandable element missing aria-expanded

**Severity:** Warning | **WCAG:** 4.1.2 Name, Role, Value

Buttons and controls that toggle collapsed/expanded content (dropdowns, accordions, menus) must include `aria-expanded` so screen readers can announce the current state.

```tsx
// BAD
<button onClick={toggleMenu}>Menu</button>

// GOOD
<button onClick={toggleMenu} aria-expanded={isOpen}>Menu</button>
```

---

### Visual Design

#### `lowContrast` - Possible low colour contrast

**Severity:** Warning | **WCAG:** 1.4.3 Contrast (Minimum)

Text must achieve a contrast ratio of at least **4.5:1** against its background for normal-sized text. The checker extracts `color` and `backgroundColor` values from inline JSX style objects and CSS rules, computes the WCAG contrast ratio, and flags combinations that fall below the threshold. CSS variables and `color-mix()` values are skipped as they cannot be statically evaluated.

```tsx
// BAD: #6e6e73 on #ffffff = ~3.9:1
<p style={{ color: "#6e6e73" }}>Subtitle text</p>

// GOOD: #4a4a4a on #ffffff = ~8.6:1
<p style={{ color: "#4a4a4a" }}>Subtitle text</p>
```

**Available fixes:** The fixer computes the minimum colour adjustment (preserving hue and saturation) to reach WCAG AA (4.5:1) or AAA (7:1), and offers options to correct either the foreground or background colour. A TODO comment option is available for cases where colours cannot be statically resolved.

---

#### `missingFocusIndicator` - Focus outline removed

**Severity:** Warning | **WCAG:** 2.4.7 Focus Visible

Removing focus outlines with `outline: none` or `outline: 0` - in CSS, JSX inline styles, or via Tailwind's `focus:outline-none` - without providing an equivalent visual indicator makes keyboard navigation invisible. The checker detects all three forms and distinguishes between element-specific removals and global/wildcard resets.

```css
/* BAD */
button:focus {
  outline: none;
}

/* GOOD: custom focus ring */
button:focus {
  outline: 2px solid #0071e3;
  outline-offset: 2px;
}
```

**Available fixes:** Replace `outline: none` with a custom ring, add `box-shadow` focus style, add Tailwind `focus:ring` classes, or insert a TODO comment.

---

### Navigation

#### `missingLinkText` - Link has no accessible text

**Severity:** Error | **WCAG:** 2.4.4 Link Purpose

`<a>` elements must contain visible text content, an `aria-label`, or an `aria-labelledby` reference. Empty anchors and icon-only links with no label are unusable by screen reader users.

```tsx
// BAD: empty anchor
<a href="/settings"></a>

// BAD: icon only, no label
<a href="/profile"><UserIcon /></a>

// GOOD
<a href="/settings">Settings</a>
<a href="/profile" aria-label="View profile"><UserIcon /></a>
```

---

#### `missingSkipLink` - Page missing skip navigation link

**Severity:** Info | **WCAG:** 2.4.1 Bypass Blocks

Pages should include a skip link as the first focusable element so keyboard users can jump directly to the main content without tabbing through repeated navigation.

```html
<!-- GOOD: place before any navigation -->
<a href="#main-content" class="skip-link">Skip to main content</a>
```

---

### Interactive Elements

#### `emptyButton` - Button has no accessible text

**Severity:** Error | **WCAG:** 4.1.2 Name, Role, Value

`<button>` elements must have either text content or an `aria-label`. An empty button is announced as "button" with no description, giving screen reader users no information about its purpose.

```tsx
// BAD
<button className="close"></button>

// GOOD
<button className="close" aria-label="Close dialog">X</button>
```

---

#### `anchorWithoutHref` - Anchor without href

**Severity:** Warning | **WCAG:** 4.1.2 Name, Role, Value

`<a>` elements without an `href` attribute are not keyboard-focusable and carry no link semantics. Elements used as interactive triggers should be `<button>` elements instead.

```tsx
// BAD
<a onClick={handleClick}>Learn more</a>

// GOOD
<button onClick={handleClick}>Learn more</button>
```

**Available fixes:**

- Convert to `<button>` (recommended)
- Add a real `href` destination (for broken navigation links)
- Add `role="button" tabIndex={0}` to keep as `<a>` with correct semantics

---

### Keyboard Navigation

#### `positiveTabindex` - Positive tabindex

**Severity:** Warning | **WCAG:** 2.4.3 Focus Order

`tabIndex` values greater than `0` override the natural document focus order and create a confusing, unpredictable experience for keyboard users. Use `tabIndex={0}` to include an element in the natural order, or `tabIndex={-1}` to remove it from the tab sequence while keeping it programmatically focusable.

```tsx
// BAD
<button tabIndex={3}>Submit</button>

// GOOD
<button tabIndex={0}>Submit</button>
```

**Available fix:** Replace the positive value with `0`.

---

### Document Structure

#### `poorHeadingHierarchy` - Heading hierarchy skip

**Severity:** Warning | **WCAG:** 1.3.1 Info and Relationships

Headings must follow a logical nesting order - `<h1>` → `<h2>` → `<h3>` - without skipping levels. Screen reader users navigate pages by heading level; unexpected jumps (e.g. `<h1>` directly followed by `<h4>`) break that mental model.

```tsx
// BAD: jumps from h1 to h4
<h1>Page Title</h1>
<h4>Subtitle</h4>

// GOOD
<h1>Page Title</h1>
<h2>Subtitle</h2>
```

**Available fixes:** Change the flagged heading to the suggested level, one level up, or any intermediate level down to `<h1>`. The fixer handles multi-line headings (opening and closing tags on different lines) correctly.

---

#### `emptyHeading` - Heading element is empty

**Severity:** Error | **WCAG:** 1.3.1 Info and Relationships

`<h1>` through `<h6>` elements must contain text or an `aria-label`. An empty heading creates a phantom entry in screen reader heading navigation.

---

#### `headingUsedForStyling` - Heading used for styling

**Severity:** Info | **WCAG:** 1.3.1 Info and Relationships

Very short headings (e.g. single words used as bold labels) inside repeated structures suggest the heading element was chosen for its visual size rather than its structural meaning. Use `<strong>`, `<span>` with appropriate styling, or `<p>` instead.

---

#### `missingMainLandmark` - Page missing main landmark

**Severity:** Warning | **WCAG:** 2.4.1 Bypass Blocks

Every page should have exactly one `<main>` element or an element with `role="main"`. This landmark lets screen reader users jump directly to primary content. The checker skips `"use client"` and `"use server"` React components (where the `<main>` is typically provided by a parent layout) and files with no JSX return (utility modules, re-exports, etc.).

---

#### `multipleMainLandmarks` - Multiple main landmarks

**Severity:** Error | **WCAG:** 1.3.1 Info and Relationships

Only one `<main>` landmark is permitted per page. Multiple `<main>` elements confuse assistive technologies about which region is primary.

---

#### `duplicateId` - Duplicate ID attribute

**Severity:** Error | **WCAG:** 4.1.1 Parsing

ID attributes must be unique within the document. Duplicate IDs break `<label for>` associations, `aria-labelledby` references, and fragment navigation.

---

#### `missingLangAttribute` - HTML element missing lang

**Severity:** Error | **WCAG:** 3.1.1 Language of Page

The `<html>` tag must have a `lang` attribute. Without it, screen readers cannot select the correct language voice and pronunciation rules.

```html
<!-- BAD -->
<html>
  <!-- GOOD -->
  <html lang="en"></html>
</html>
```

---

#### `missingPageTitle` - Page missing descriptive title

**Severity:** Error | **WCAG:** 2.4.2 Page Titled

Every HTML page must have a `<title>` element in `<head>`. Generic titles like "Untitled Document" are also flagged.

---

### Semantic HTML

#### `nonSemanticContainer` - Non-semantic container

**Severity:** Info | **WCAG:** 1.3.1 Info and Relationships

`<div>` and `<span>` elements used as structural containers (navigation, headers, footers, sidebars, articles) should be replaced with the appropriate semantic HTML element. Semantic elements expose meaning directly to assistive technologies without requiring additional ARIA.

```tsx
// BAD
<div className="site-header">...</div>

// GOOD
<header>...</header>
```

---

#### `missingNavLandmark` - Navigation list should use `<nav>`

**Severity:** Info | **WCAG:** 1.3.1 Info and Relationships

Navigation menus (`<ul>` containing multiple links) should be wrapped in a `<nav>` element or have `role="navigation"` so screen reader users can identify and skip to/from navigation landmarks.

---

#### `listItemOutsideList` - List item outside list

**Severity:** Error | **WCAG:** 4.1.1 Parsing

`<li>` elements must be direct children of `<ul>`, `<ol>`, or `<menu>`. Orphaned list items violate the HTML specification and produce unpredictable output in screen readers.

---

### Tables & Data

#### `missingTableHeaders` - Table missing header cells

**Severity:** Warning | **WCAG:** 1.3.1 Info and Relationships

Data tables must include `<th>` elements (or cells with `role="columnheader"`) to give columns and rows identifiable labels. Without headers, screen readers cannot associate data cells with their meaning.

```html
<!-- BAD -->
<table>
  <tr>
    <td>Name</td>
    <td>Score</td>
  </tr>
  <tr>
    <td>Alice</td>
    <td>98</td>
  </tr>
</table>

<!-- GOOD -->
<table>
  <tr>
    <th scope="col">Name</th>
    <th scope="col">Score</th>
  </tr>
  <tr>
    <td>Alice</td>
    <td>98</td>
  </tr>
</table>
```

---

## Auto-Fix System

Every rule in the extension has a corresponding fixer. Fixes are available in three ways:

### 1. Inline Lightbulb (Quickfix)

Click the lightbulb icon that appears next to any flagged line, or press `Ctrl+.` / `Cmd+.` when the cursor is on a violation. A menu of available fixes is shown.

![Inline lightbulb quick fix menu](src/img/inlineLightbulbQuickFixMenu.png)

### 2. Hover Tooltip Fix Link

Hover over any underlined violation. The tooltip shows the rule explanation, WCAG criterion, and an **Apply auto-fix** link that triggers the preferred fix directly.

![Hover tooltip with auto-fix link](src/img/hoverTooltip.png)

### 3. Fix All Issues in File

Run **A11y: Fix All Issues in File** from the Command Palette to automatically apply all available fixes across the entire active file. The command:

- Applies one fix per pass and re-runs the checker between passes so line numbers are always fresh
- Shows a progress notification during fixing
- Reports a completion summary: how many issues were fixed and how many remain for manual review
- Uses a safety limit of 50 passes to prevent infinite loops

![Fix All completion notification](src/img/completionNotification.png)

### Fix Quality Principles

All fixers are built around several shared principles:

- **Multi-line safety** - fixers collect the full element text across lines before editing, so a `<div onClick={...}\n>` with its handler on a different line from the tag name is handled correctly
- **JSX expression awareness** - attribute parsing tracks `{}` brace depth, so a `>` inside `src={a > b ? x : y}` never prematurely terminates tag collection
- **No double-attributes** - before inserting a new attribute, fixers strip any existing broken version of that attribute to avoid duplicates
- **Semantic preference** - where a non-semantic element can be converted to a semantic one (e.g. `<div onClick>` → `<button>`), that option is always offered as an alternative

---

## Commands

Access all commands via the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`):

| Command                                   | Description                                                         |
| ----------------------------------------- | ------------------------------------------------------------------- |
| **A11y: Enable Accessibility Assistant**  | Start continuous checking and enable all watchers                   |
| **A11y: Disable Accessibility Assistant** | Stop checking and clear all diagnostics                             |
| **A11y: Toggle Accessibility Assistant**  | Enable if disabled, disable if enabled                              |
| **A11y: Check Current File**              | Run a one-off check on the active file                              |
| **A11y: Check All Files**                 | Scan all `.tsx`, `.jsx`, `.html`, and `.css` files in the workspace |
| **A11y: Fix All Issues in File**          | Apply all available auto-fixes to the active file                   |
| **A11y: Show Statistics Dashboard**       | Open the metrics webview panel                                      |
| **A11y: Open Settings**                   | Open the extension settings webview                                 |
| **A11y: Export Accessibility Report**     | Generate and save a text report                                     |
| **A11y: Toggle Visual Overlays**          | Show or hide the background highlight decorations                   |
| **A11y: Show Quick Actions**              | Open the quick-pick action menu                                     |

---

## Keyboard Shortcuts

| Shortcut (Windows/Linux) | Shortcut (Mac) | Action                         |
| ------------------------ | -------------- | ------------------------------ |
| `Ctrl+Shift+A`           | `Cmd+Shift+A`  | Toggle Accessibility Assistant |
| `Ctrl+Shift+F`           | `Cmd+Shift+F`  | Check Current File             |
| `Ctrl+Shift+E`           | `Cmd+Shift+E`  | Show Settings Dashboard        |
| `Ctrl+Shift+S`           | `Cmd+Shift+S`  | Show Statistics Dashboard      |
| `Ctrl+Shift+P`           | `Cmd+Shift+P`  | Show Quick Actions             |

---

## Configuration

All settings are available under the `a11yAssistant` namespace in VS Code settings (`.vscode/settings.json` or user settings).

### Enabled Rules

Control exactly which rules are active. Remove a key from the array to disable that rule entirely.

```json
"a11yAssistant.enabledRules": [
  "missingAlt",
  "videoWithoutCaptions",
  "unlabelledInput",
  "missingFormLabel",
  "missingAutocomplete",
  "submitButtonOutsideForm",
  "missingRole",
  "invalidAriaAttribute",
  "redundantAriaRole",
  "missingAriaExpanded",
  "lowContrast",
  "missingFocusIndicator",
  "missingLinkText",
  "missingSkipLink",
  "emptyButton",
  "anchorWithoutHref",
  "positiveTabindex",
  "missingTableHeaders",
  "poorHeadingHierarchy",
  "emptyHeading",
  "headingUsedForStyling",
  "missingMainLandmark",
  "multipleMainLandmarks",
  "duplicateId",
  "missingLangAttribute",
  "missingPageTitle",
  "nonSemanticContainer",
  "missingNavLandmark",
  "listItemOutsideList"
]
```

### Severity Overrides

Override the default severity level for any rule. Valid values are `"error"`, `"warning"`, and `"info"`.

```json
"a11yAssistant.severityOverrides": {
  "missingAlt": "error",
  "lowContrast": "warning",
  "nonSemanticContainer": "info"
}
```

### Other Settings

| Setting                               | Default | Description                                                                                              |
| ------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `a11yAssistant.maxDiagnosticsPerFile` | `500`   | Cap the number of diagnostics reported per file to protect performance on very large files               |
| `a11yAssistant.checkPerformance`      | `false` | Log checker execution time and issue count to the developer console                                      |
| `a11yAssistant.showVisualOverlays`    | `true`  | Show coloured background highlights behind flagged ranges in addition to underlines                      |
| `a11yAssistant.autoCheckOnSave`       | `true`  | Re-run the checker automatically whenever a supported file is saved                                      |
| `a11yAssistant.checkedFiles`          | `[]`    | Restrict checking to a specific list of file paths. An empty array means all supported files are checked |

---

## User Interface

### Inline Diagnostics

Violations are shown as coloured underlines directly in the editor. Three visual layers are applied:

- **Red underline + red background highlight** - Error severity
- **Orange underline + orange background highlight** - Warning severity
- **Blue underline + blue background highlight** - Info severity

All violations also appear in the **Problems** panel (`Ctrl+Shift+M`) grouped by file, with a severity icon and the rule message. Clicking a problem entry jumps the editor to the exact flagged line.

![Editor with violation highlights and Problems panel](src/img/highlightsAndProblemView.png)

### Hover Tooltips

Hovering over any flagged range shows a rich tooltip containing:

- **Rule message** (bold)
- **Category** and **Severity** badges
- **WCAG criterion** reference
- **Full explanation** of why the issue matters
- A **Learn more** link to the relevant WCAG quickref page
- An **Apply auto-fix** command link (when a fix is available)

![Hover tooltip showing rule explanation and WCAG criterion](src/img/hoverTooltip.png)

### Statistics Dashboard

Open via **A11y: Show Statistics Dashboard** or `Ctrl+Shift+S` / `Cmd+Shift+S`. The dashboard shows:

- Total issue count across all open files
- Breakdown by rule category (Images, Forms, Navigation, etc.)
- Breakdown by severity (Errors / Warnings / Info)
- Per-session statistics: checks run, issues found, issues fixed

![Accessibility Statistics Dashboard - Overview](src/img/accessiblityStatsDashboardPic1.png)

![Accessibility Statistics Dashboard - Issue Breakdown](src/img/accessiblityStatsDashboardPic2.png)

### Settings Panel

Open via **A11y: Open Settings** or `Ctrl+Shift+E` / `Cmd+Shift+E`. The settings panel provides a visual interface to:

- Toggle individual rules on or off with checkboxes
- Browse rules grouped by category
- Filter by severity
- Change severity overrides with a dropdown per rule

Changes made in the settings panel are written back to `settings.json` immediately.

![Settings panel - Rule configuration](src/img/settingsPic1.png)

![Settings panel - File scope](src/img/settingsPic2.png)

---

## Architecture

```
a11y-assistant/
├── extension.tsx               # VS Code activation, command registration, file watchers
├── allyChecker.tsx             # Main check orchestrator - runs all rules, returns diagnostics
├── autoFixes.tsx               # CodeActionProvider - routes diagnostics to fixer functions
├── diagnosticsMessages.tsx     # Central rule registry - messages, explanations, WCAG refs
├── dashboardWebview.ts         # Statistics dashboard HTML generator
├── settingsWebview.ts          # Settings panel HTML generator
├── reportGenerator.ts          # Plain-text accessibility report exporter
└── rules/
    ├── types.ts                # Shared type definitions (A11yCheckOptions, etc.)
    ├── checkers.ts             # Re-export barrel for all checker modules
    ├── fixers.ts               # Re-export barrel for all fixer modules
    ├── patterns.ts             # Shared regex pattern factories and tag/attribute parsers
    ├── utils.ts                # Shared utility functions (color math, DOM helpers, etc.)
    └── checks/
        ├── missingAlt.ts
        ├── missingRole.ts
        ├── lowContrast.ts
        ├── headingHierarchy.ts
        ├── anchorWithoutHref.ts
        └── ...                  # One file per rule
    └── fixers/
        ├── missingAltFixer.ts
        ├── missingRoleFixer.ts
        ├── lowContrastFixer.ts
        ├── poorHeadingHierarchyFixer.ts
        ├── anchorWithoutHrefFixer.ts
        └── ...                  # One fixer file per rule
```

### Adding a New Rule

1. Add an entry to `diagnosticsMessages.tsx` with `message`, `explanation`, `criterion`, `link`, `severity`, and `category`.
2. Create a checker function in `rules/checks/myNewRule.ts` that accepts `(lines, lineIndex, options)` and returns `vscode.Diagnostic[]`.
3. Export it from `rules/checkers.ts`.
4. Call it inside `allyChecker.tsx` in the appropriate section (document-level or line-by-line).
5. Create a fixer function in `rules/fixers/myNewRuleFixer.ts` that accepts `(document, diagnostic)` and returns `vscode.CodeAction[]`.
6. Export it from `rules/fixers.ts`.
7. Add a branch to the `provideCodeActions` method in `autoFixes.tsx` to route the new diagnostic message to the new fixer.

---

## Supported File Types

| Extension | Language ID       | Notes                                                   |
| --------- | ----------------- | ------------------------------------------------------- |
| `.tsx`    | `typescriptreact` | Full support - all rules active                         |
| `.jsx`    | `javascriptreact` | Full support - all rules active                         |
| `.html`   | `html`            | Full support - all rules active                         |
| `.css`    | `css`             | CSS-specific rules only (low contrast, focus indicator) |

---

## WCAG Coverage

A11y Assistant covers the following WCAG 2.2 success criteria:

| Criterion | Level | Description               | Rules                                                                                                                                                                                                                                  |
| --------- | ----- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1     | A     | Non-text Content          | `missingAlt`                                                                                                                                                                                                                           |
| 1.2.2     | A     | Captions (Prerecorded)    | `videoWithoutCaptions`                                                                                                                                                                                                                 |
| 1.3.1     | A     | Info and Relationships    | `missingTableHeaders`, `poorHeadingHierarchy`, `emptyHeading`, `headingUsedForStyling`, `missingMainLandmark`, `multipleMainLandmarks`, `nonSemanticContainer`, `missingNavLandmark`, `listItemOutsideList`, `submitButtonOutsideForm` |
| 1.3.5     | AA    | Identify Input Purpose    | `missingAutocomplete`                                                                                                                                                                                                                  |
| 1.4.3     | AA    | Contrast (Minimum)        | `lowContrast`                                                                                                                                                                                                                          |
| 2.4.1     | A     | Bypass Blocks             | `missingSkipLink`, `missingMainLandmark`                                                                                                                                                                                               |
| 2.4.2     | A     | Page Titled               | `missingPageTitle`                                                                                                                                                                                                                     |
| 2.4.3     | A     | Focus Order               | `positiveTabindex`                                                                                                                                                                                                                     |
| 2.4.4     | A     | Link Purpose (In Context) | `missingLinkText`                                                                                                                                                                                                                      |
| 2.4.7     | AA    | Focus Visible             | `missingFocusIndicator`                                                                                                                                                                                                                |
| 3.1.1     | A     | Language of Page          | `missingLangAttribute`                                                                                                                                                                                                                 |
| 3.3.2     | A     | Labels or Instructions    | `missingFormLabel`                                                                                                                                                                                                                     |
| 4.1.1     | A     | Parsing                   | `duplicateId`, `listItemOutsideList`                                                                                                                                                                                                   |
| 4.1.2     | A     | Name, Role, Value         | `unlabelledInput`, `missingRole`, `emptyButton`, `invalidAriaAttribute`, `redundantAriaRole`, `missingAriaExpanded`, `anchorWithoutHref`                                                                                               |

---

_Making the web accessible, one component at a time._
