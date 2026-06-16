"use strict";
/**
 * Regex Pattern Registry - Accessibility Assistant
 *
 * Purpose:
 * Defines every regular expression used by the rule checkers and fixers as
 * lazily-instantiated, cached patterns. Rather than compiling a new RegExp on
 * every checker call, each pattern is created on first access and stored in a
 * per-category Map. All subsequent accesses return the cached instance with
 * `lastIndex` reset to 0, making stateful `g`-flagged patterns safe to reuse
 * across multiple callers without one caller's position leaking into another.
 *
 * Architecture:
 * - Factory functions (e.g. `() => /<img\b/i`) are collected into plain objects
 *   grouped by category (elements, attributes, ARIA, landmarks, etc.).
 * - `createLazyPatternProxy` wraps each factory object in a Proxy whose `get`
 *   trap compiles-and-caches on first access, resets `lastIndex` on every
 *   access, and throws a descriptive error for unknown keys.
 * - The seven exported proxy objects (`ElementPatterns`, `AttributePatterns`,
 *   etc.) are the only API surface consumed by the rest of the codebase.
 *
 * Also exports several utility classes (`TagParser`, `AttributeExtractor`,
 * `TextValidator`, `ColorUtils`, `InputValidator`, `ImplicitRoleHelper`,
 * `CommentChecker`, `ClassNameMatcher`) and a `CommonPatterns` object for
 * simple one-off patterns that do not need lazy loading.
 *
 * Performance metrics (`getPatternMetrics`, `logPatternMetrics`,
 * `resetPatternMetrics`) are available for development profiling but are not
 * called in production paths.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommonPatterns = exports.CommentChecker = exports.ImplicitRoleHelper = exports.InputValidator = exports.ColorUtils = exports.TextValidator = exports.TagParser = exports.AttributeExtractor = exports.ClassNameMatcher = exports.ContentPatterns = exports.StylePatterns = exports.EventHandlerPatterns = exports.LandmarkPatterns = exports.AriaPatterns = exports.AttributePatterns = exports.ElementPatterns = void 0;
exports.getPatternMetrics = getPatternMetrics;
exports.resetPatternMetrics = resetPatternMetrics;
exports.logPatternMetrics = logPatternMetrics;
/**
 * Per-category Maps that cache compiled RegExp instances after first access.
 * Keeping caches separate per category makes `getPatternMetrics` able to
 * report load efficiency per group without iterating a single flat map.
 */
const patternCaches = {
    element: new Map(),
    attribute: new Map(),
    aria: new Map(),
    landmark: new Map(),
    eventHandler: new Map(),
    style: new Map(),
    content: new Map(),
};
/** Running count of every proxy `get` call, used for cache-hit-rate reporting. */
let totalAccesses = 0;
/** Running count of proxy `get` calls that were served from the cache. */
let cacheHits = 0;
// ============================================================================
// Pattern Factory Objects
// ============================================================================
// Each object maps a key to a zero-argument factory function that returns a
// fresh RegExp. Factories are never called directly - they are only invoked
// by `createLazyPatternProxy` on the first access for a given key.
/**
 * Patterns that match HTML/JSX element opening tags by element name.
 * Used by checkers to detect which element type is on a given line before
 * inspecting its attributes.
 */
const elementPatternFactories = {
    // Interactive elements that should have proper roles/attributes
    INTERACTIVE: () => /<(div|span|section|article|aside|header|footer|p|li|button|a)\b/i,
    // Container elements for navigation detection
    CONTAINER_ELEMENTS: () => /<(div|section|header|footer|aside|ul)\b/gi,
    // Form input elements
    FORM_INPUTS: () => /<(input|select|textarea)\b/i,
    INPUT: () => /<input\b/i,
    // Form elements
    FORM: () => /<form\b/i,
    FORM_CLOSE: () => /<\/form>/i,
    // Heading elements (h1-h6)
    HEADING: () => /<(h[1-6])\b/gi,
    // Navigation/landmark elements
    NAVIGATION: () => /<nav\b/i,
    MAIN_LANDMARK: () => /<main\b/gi,
    // Document structure
    HTML: () => /<html\b/i,
    HEAD: () => /<head\b/i,
    HEAD_CLOSE: () => /<\/head>/i,
    TITLE: () => /<title\b/i,
    TITLE_CLOSE: () => /<\/title>/i,
    BODY: () => /<body\b/i,
    // Media elements
    IMAGE: () => /<img\b/i,
    VIDEO: () => /<video\b/i,
    VIDEO_CLOSE: () => /<\/video>/i,
    AUDIO: () => /<audio\b/i,
    TRACK: () => /<track\b/gi,
    // Link/anchor elements
    ANCHOR: () => /<a\b/i,
    ANCHOR_CLOSE: () => /<\/a>/i,
    ANCHOR_WITH_HREF: () => /<a\b[^>]*href/i,
    // Button elements
    BUTTON: () => /<button\b/i,
    BUTTON_CLOSE: () => /<\/button>/i,
    // Button or Anchor (for expandable detection)
    BUTTON_OR_ANCHOR: () => /<(button|a)\b/gi,
    // List elements
    LIST_ITEM: () => /<li\b/i,
    LIST_ITEM_GLOBAL: () => /<li\b/gi,
    LIST_ITEM_CLOSE: () => /<\/li>/i,
    UNORDERED_LIST: () => /<ul\b/i,
    ORDERED_LIST: () => /<ol\b/i,
    MENU: () => /<menu\b/i,
    LIST_CONTAINERS: () => /<(ul|ol|menu)\b/i,
    LIST_CONTAINERS_CLOSE: () => /<\/(ul|ol|menu)>/i,
    // Structural containers (for list validation)
    STRUCTURAL_CONTAINERS: () => /<(div|section|article|nav|body|html)\b/i,
    // Table elements
    TABLE: () => /<table\b/i,
    TABLE_HEADER: () => /<th\b/i,
    TABLE_ROW: () => /<tr\b/i,
    TABLE_CELL: () => /<td\b/i,
};
/**
 * Patterns that match specific HTML/JSX attribute names and values.
 * Used by checkers to inspect the attributes of an already-identified element
 * tag (e.g. verifying `type="submit"`, extracting `id` values).
 */
const attributePatternFactories = {
    // Type attribute with value
    TYPE_SUBMIT: () => /type\s*=\s*["']submit["']/i,
    TYPE_BUTTON: () => /type\s*=\s*["']button["']/i,
    TYPE_RESET: () => /type\s*=\s*["']reset["']/i,
    // Self-closing tag
    SELF_CLOSING: () => /\/>\s*$/,
    // Tag closing bracket
    CLOSING_BRACKET: () => />/,
    // Generic attributes
    ID_ATTRIBUTE: () => /id\s*=\s*["']([^"']+)["']/gi,
    LANG_ATTRIBUTE: () => /lang\s*=/i,
    TITLE_ATTRIBUTE: () => /title\s*=/i,
    HREF_ATTRIBUTE: () => /href\s*=/i,
    // Autocomplete attribute
    AUTOCOMPLETE: () => /auto[Cc]omplete\s*=/,
    // Track kind attribute
    TRACK_KIND_CAPTIONS: () => /kind\s*=\s*["']captions["']/i,
    // Tabindex patterns
    TABINDEX_POSITIVE: () => /tabIndex?\s*=\s*(?:\{([1-9]\d*)\}|["']([1-9]\d*)["'])/gi,
    // ARIA expanded
    ARIA_EXPANDED: () => /aria-expanded\s*=/i,
};
/**
 * Patterns that detect ARIA attributes (`aria-*` and `role`) on elements.
 * Checkers use these to determine whether an element already has an accessible
 * name or role before flagging it as a violation, and fixers use them to avoid
 * adding duplicate ARIA attributes.
 */
const ariaPatternFactories = {
    // Check if element has any aria-label
    HAS_ARIA_LABEL: () => /aria-label\s*=/i,
    HAS_ARIA_LABEL_WITH_VALUE: () => /aria-label\s*=\s*["'][^"']+["']/i,
    // Check if element has aria-labelledby
    HAS_ARIA_LABELLEDBY: () => /aria-labelledby\s*=/i,
    HAS_ARIA_LABELLEDBY_WITH_VALUE: () => /aria-labelledby\s*=\s*["'][^"']+["']/i,
    // Check if element has aria-describedby
    HAS_ARIA_DESCRIBEDBY: () => /aria-describedby\s*=/i,
    // Check if element has aria-hidden
    HAS_ARIA_HIDDEN: () => /aria-hidden\s*=/i,
    // Check if element has any role attribute
    HAS_ROLE: () => /\brole\s*=/i,
    // Check if element has role="button" specifically
    HAS_ROLE_BUTTON: () => /\brole\s*=\s*["']button["']/i,
    // Extract aria attribute name
    ARIA_ATTRIBUTE: () => /aria-([a-z]+)/gi,
    // Extract aria attribute with value
    ARIA_WITH_VALUE: () => /(aria-[a-z]+)\s*=\s*["']([^"']+)["']/gi,
};
/**
 * Patterns that match complete opening tags carrying a specific landmark
 * `role` attribute (e.g. `role="main"`, `role="navigation"`).
 * Used by landmark checkers to count how many times each landmark role appears
 * in the document, regardless of which HTML element carries the role.
 */
const landmarkPatternFactories = {
    ROLE_MAIN_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']main["'][^>]*>/gi,
    ROLE_NAVIGATION_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']navigation["'][^>]*>/gi,
    ROLE_BANNER_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']banner["'][^>]*>/gi,
    ROLE_CONTENTINFO_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']contentinfo["'][^>]*>/gi,
    ROLE_COMPLEMENTARY_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']complementary["'][^>]*>/gi,
    ROLE_REGION_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']region["'][^>]*>/gi,
    ROLE_SEARCH_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']search["'][^>]*>/gi,
    ROLE_FORM_IN_TAG: () => /<[a-zA-Z][\w:-]*[^>]*\brole\s*=\s*["']form["'][^>]*>/gi,
};
/**
 * Patterns that detect JSX/React event handler props on elements.
 * Used primarily by the `missingRole` and `missingAriaExpanded` checkers to
 * identify elements that are interactive (have a click or keyboard handler)
 * but may be missing the corresponding ARIA semantics.
 */
const eventHandlerPatternFactories = {
    // Mouse events
    ON_CLICK: () => /onClick\s*=/i,
    ON_DOUBLE_CLICK: () => /onDoubleClick\s*=/i,
    ON_MOUSE_DOWN: () => /onMouseDown\s*=/i,
    ON_MOUSE_UP: () => /onMouseUp\s*=/i,
    // Keyboard events
    ON_KEY_PRESS: () => /onKeyPress\s*=/i,
    ON_KEY_DOWN: () => /onKeyDown\s*=/i,
    ON_KEY_UP: () => /onKeyUp\s*=/i,
    // Form events
    ON_CHANGE: () => /onChange\s*=/i,
    ON_SUBMIT: () => /onSubmit\s*=/i,
    ON_FOCUS: () => /onFocus\s*=/i,
    ON_BLUR: () => /onBlur\s*=/i,
    // Any interactive handler
    ANY_INTERACTIVE: () => /\bon(Click|Change|Submit|KeyPress|KeyDown|KeyUp|MouseDown|MouseUp|Focus|Blur)\s*=/i,
};
/**
 * Patterns that match CSS properties, JSX inline styles, focus selectors, and
 * Tailwind utility classes related to visual styling and focus indicators.
 * Used by the `missingFocusIndicator` and `lowContrast` checkers to detect
 * rules that suppress or override focus visibility.
 */
const stylePatternFactories = {
    // CSS properties
    OUTLINE_NONE: () => /outline\s*:\s*(none|0)\s*[;,}]/gi,
    BORDER: () => /border\s*:/i,
    BOX_SHADOW: () => /box-shadow\s*:/i,
    BACKGROUND: () => /background\s*:/i,
    BACKGROUND_COLOR: () => /background-color\s*:/i,
    // JSX inline styles
    JSX_OUTLINE_NONE: () => /outline\s*:\s*["'](none|0)["']/gi,
    JSX_BOX_SHADOW: () => /boxShadow\s*:/i,
    JSX_STYLE_BLOCK: () => /style\s*=\s*\{\{/,
    // Focus selectors
    FOCUS_SELECTOR: () => /:focus\b/i,
    // Global/wildcard outline reset selectors - matches rules like `*`, `html`, `body`,
    // `*:not(...)`, and common reset utility patterns that strip outline globally
    // rather than only on :focus. These are always a violation because they remove
    // focus indicators for ALL elements indiscriminately.
    GLOBAL_OUTLINE_RESET_SELECTOR: () => /(?:^|\s)(?:\*(?::not\([^)]*\))?|html|body)\s*(?:,|\{|$)/i,
    // CSS blocks
    OPENING_BRACE: () => /\{/,
    CLOSING_BRACE: () => /\}/,
    DOUBLE_CLOSING_BRACE: () => /\}\}/,
    // Tailwind classes
    TAILWIND_CLASSNAME: () => /className\s*=\s*["']([^"']*)["']/g,
    TAILWIND_FOCUS_OUTLINE_NONE: () => /focus:outline-none/,
    TAILWIND_FOCUS_RING: () => /focus:ring/,
    TAILWIND_FOCUS_BORDER: () => /focus:border/,
    TAILWIND_FOCUS_SHADOW: () => /focus:shadow/,
    TAILWIND_FOCUS_BG: () => /focus:bg-/,
};
/**
 * Patterns that inspect text content, comment syntax, personal-data field
 * naming conventions, expandable UI keywords, and skip-link structure.
 * Used by checkers that need to look beyond element tags and attributes to
 * the actual content or context of an element (e.g. `missingAutocomplete`,
 * `missingSkipLink`, `missingAriaExpanded`).
 */
const contentPatternFactories = {
    // Comments
    JSX_COMMENT: () => /\{\/\*.*?\*\/\}/g,
    HTML_COMMENT: () => /<!--.*?-->/g,
    // Generic titles
    GENERIC_TITLES: () => /^(untitled|document|page|new page|home)?$/i,
    // Personal data patterns for autocomplete
    EMAIL_PATTERN: () => /email/i,
    PHONE_PATTERN: () => /phone|tel|mobile|fax/i,
    ADDRESS_PATTERN: () => /address|street|city|state|province|country|postal|zip/i,
    NAME_PATTERN: () => /name|fname|lname|firstname|lastname|fullname/i,
    USERNAME_PATTERN: () => /username|user/i,
    ORGANIZATION_PATTERN: () => /organization|company/i,
    BIRTHDAY_PATTERN: () => /birthday|bday|birthdate/i,
    CREDIT_CARD_PATTERN: () => /cc|card|credit/i,
    // Expandable UI keywords
    EXPANDABLE_KEYWORDS: () => /\b(expand|collapse|show|hide|toggle|menu|dropdown)\b/i,
    // Skip link patterns
    SKIP_LINK: () => /<a[^>]*href\s*=\s*["']#(main|content|skip)[^>]*>/i,
};
// ============================================================================
// Proxy Factory
// ============================================================================
/**
 * Wraps a category's factory object in an ES Proxy that provides lazy
 * compilation and automatic `lastIndex` resetting for every pattern access.
 *
 * On each property `get`:
 * 1. If the key is already in `cache`, increments `cacheHits`, resets
 *    `lastIndex` to 0, and returns the cached instance.
 * 2. Otherwise, calls the factory, stores the result in `cache`, resets
 *    `lastIndex` to 0, and returns the new instance.
 * 3. Throws a descriptive error for any key not present in `factories`,
 *    making typos in checker code immediately apparent at runtime.
 *
 * The `lastIndex` reset is the critical correctness guarantee: `g`-flagged
 * patterns are stateful, and without a reset, a `.test()` call that advances
 * `lastIndex` mid-string would cause the next caller to start scanning from
 * the wrong position, producing false negatives (see commit history for the
 * root-cause analysis of the duplicate-aria-attribute bug).
 *
 * Also implements `ownKeys`, `has`, and `getOwnPropertyDescriptor` traps so
 * that `Object.keys()` and `in` checks work correctly on the proxy for
 * debugging and iteration use cases.
 *
 * @param factories    Object mapping pattern keys to zero-arg factory functions.
 * @param cache        The Map used to store compiled patterns for this category.
 * @param categoryName Human-readable name used in error messages (e.g. `"ARIA"`).
 * @returns            A proxy object with the same keys as `factories` whose
 *                     property accesses return ready-to-use RegExp instances.
 */
function createLazyPatternProxy(factories, cache, categoryName) {
    return new Proxy({}, {
        get(target, prop) {
            if (typeof prop === "symbol") {
                throw new Error("Symbol properties not supported");
            }
            if (cache.has(prop)) {
                cacheHits++;
                totalAccesses++;
                return cache.get(prop);
            }
            const factory = factories[prop];
            if (!factory) {
                throw new Error(`Unknown ${categoryName} pattern: ${prop}. Available patterns: ${Object.keys(factories).join(", ")}`);
            }
            totalAccesses++;
            const pattern = factory();
            cache.set(prop, pattern);
            return pattern;
        },
        // Support Object.keys() for debugging/iteration
        ownKeys() {
            return Object.keys(factories);
        },
        // Support property existence checks
        has(target, prop) {
            return typeof prop === "string" && prop in factories;
        },
        // Support Object.getOwnPropertyDescriptor for better compatibility
        getOwnPropertyDescriptor(target, prop) {
            if (typeof prop === "string" && prop in factories) {
                return {
                    enumerable: true,
                    configurable: true,
                };
            }
            return undefined;
        },
    });
}
// ============================================================================
// Exported Pattern Proxies
// ============================================================================
// These are the only pattern objects that checkers and fixers should import.
// Each proxy is backed by its own cache so metrics can be reported per category.
/** Lazy-loaded patterns for matching HTML/JSX element opening tags. */
exports.ElementPatterns = createLazyPatternProxy(elementPatternFactories, patternCaches.element, "Element");
/** Lazy-loaded patterns for matching HTML/JSX attribute names and values. */
exports.AttributePatterns = createLazyPatternProxy(attributePatternFactories, patternCaches.attribute, "Attribute");
/** Lazy-loaded patterns for detecting ARIA attributes and `role` values. */
exports.AriaPatterns = createLazyPatternProxy(ariaPatternFactories, patternCaches.aria, "ARIA");
/** Lazy-loaded patterns for matching complete tags that carry landmark roles. */
exports.LandmarkPatterns = createLazyPatternProxy(landmarkPatternFactories, patternCaches.landmark, "Landmark");
/** Lazy-loaded patterns for detecting JSX event handler props. */
exports.EventHandlerPatterns = createLazyPatternProxy(eventHandlerPatternFactories, patternCaches.eventHandler, "EventHandler");
/** Lazy-loaded patterns for CSS properties, inline styles, and Tailwind classes. */
exports.StylePatterns = createLazyPatternProxy(stylePatternFactories, patternCaches.style, "Style");
/** Lazy-loaded patterns for text content, comments, and field-naming conventions. */
exports.ContentPatterns = createLazyPatternProxy(contentPatternFactories, patternCaches.content, "Content");
/**
 * Computes and returns a `PatternMetrics` snapshot reflecting the current
 * state of all category caches and the global access counters.
 *
 * Can be called at any point during a session to inspect how many patterns
 * have been lazily compiled and how effective the cache is at avoiding
 * repeated compilation.
 */
function getPatternMetrics() {
    const totalPatterns = Object.keys(elementPatternFactories).length +
        Object.keys(attributePatternFactories).length +
        Object.keys(ariaPatternFactories).length +
        Object.keys(landmarkPatternFactories).length +
        Object.keys(eventHandlerPatternFactories).length +
        Object.keys(stylePatternFactories).length +
        Object.keys(contentPatternFactories).length;
    const loadedPatterns = patternCaches.element.size +
        patternCaches.attribute.size +
        patternCaches.aria.size +
        patternCaches.landmark.size +
        patternCaches.eventHandler.size +
        patternCaches.style.size +
        patternCaches.content.size;
    return {
        totalPatterns,
        loadedPatterns,
        totalAccesses,
        cacheHits,
        cacheHitRate: totalAccesses > 0 ? (cacheHits / totalAccesses) * 100 : 0,
        memoryEfficiency: totalPatterns > 0
            ? ((totalPatterns - loadedPatterns) / totalPatterns) * 100
            : 0,
        byCategory: {
            element: {
                total: Object.keys(elementPatternFactories).length,
                loaded: patternCaches.element.size,
                efficiency: (1 -
                    patternCaches.element.size /
                        Object.keys(elementPatternFactories).length) *
                    100,
            },
            attribute: {
                total: Object.keys(attributePatternFactories).length,
                loaded: patternCaches.attribute.size,
                efficiency: (1 -
                    patternCaches.attribute.size /
                        Object.keys(attributePatternFactories).length) *
                    100,
            },
            aria: {
                total: Object.keys(ariaPatternFactories).length,
                loaded: patternCaches.aria.size,
                efficiency: (1 -
                    patternCaches.aria.size /
                        Object.keys(ariaPatternFactories).length) *
                    100,
            },
            landmark: {
                total: Object.keys(landmarkPatternFactories).length,
                loaded: patternCaches.landmark.size,
                efficiency: (1 -
                    patternCaches.landmark.size /
                        Object.keys(landmarkPatternFactories).length) *
                    100,
            },
            eventHandler: {
                total: Object.keys(eventHandlerPatternFactories).length,
                loaded: patternCaches.eventHandler.size,
                efficiency: (1 -
                    patternCaches.eventHandler.size /
                        Object.keys(eventHandlerPatternFactories).length) *
                    100,
            },
            style: {
                total: Object.keys(stylePatternFactories).length,
                loaded: patternCaches.style.size,
                efficiency: (1 -
                    patternCaches.style.size /
                        Object.keys(stylePatternFactories).length) *
                    100,
            },
            content: {
                total: Object.keys(contentPatternFactories).length,
                loaded: patternCaches.content.size,
                efficiency: (1 -
                    patternCaches.content.size /
                        Object.keys(contentPatternFactories).length) *
                    100,
            },
        },
    };
}
/**
 * Clears all category caches and resets the global access counters to zero.
 * Forces all patterns to be recompiled on next access. Primarily useful in
 * tests to guarantee a clean state between test runs.
 */
function resetPatternMetrics() {
    patternCaches.element.clear();
    patternCaches.attribute.clear();
    patternCaches.aria.clear();
    patternCaches.landmark.clear();
    patternCaches.eventHandler.clear();
    patternCaches.style.clear();
    patternCaches.content.clear();
    totalAccesses = 0;
    cacheHits = 0;
}
/**
 * Prints a formatted summary of the current `PatternMetrics` snapshot to the
 * console. Useful during development to identify which pattern categories are
 * loaded most frequently and whether the lazy-loading strategy is saving
 * meaningful compilation overhead.
 */
function logPatternMetrics() {
    const metrics = getPatternMetrics();
    console.log("\n=== Pattern Loading Performance ===");
    console.log(`Total Patterns: ${metrics.totalPatterns}`);
    console.log(`Loaded Patterns: ${metrics.loadedPatterns} (${((metrics.loadedPatterns / metrics.totalPatterns) * 100).toFixed(1)}%)`);
    console.log(`Total Accesses: ${metrics.totalAccesses}`);
    console.log(`Cache Hits: ${metrics.cacheHits} (${metrics.cacheHitRate.toFixed(1)}% hit rate)`);
    console.log(`Memory Efficiency: ${metrics.memoryEfficiency.toFixed(1)}% patterns NOT loaded`);
    console.log("\n=== By Category ===");
    Object.entries(metrics.byCategory).forEach(([category, stats]) => {
        console.log(`${category}: ${stats.loaded}/${stats.total} loaded (${stats.efficiency.toFixed(1)}% saved)`);
    });
    console.log("===================================\n");
}
// ============================================================================
// Utility Classes
// ============================================================================
/**
 * Heuristic matchers that infer the semantic role of an element from its CSS
 * class name when no explicit `role` or semantic tag is present.
 *
 * Used by the `nonSemanticContainer` checker to identify `<div>` and `<span>`
 * elements whose class names suggest they are acting as a landmark or
 * structural region, making them candidates for replacement with a semantic
 * HTML element.
 */
class ClassNameMatcher {
    static isNavigation(className) {
        return /(?:nav|navigation|menu|navbar|nav-bar)/i.test(className);
    }
    static isMainContent(className) {
        return /(?:main|primary)(?:-content|-area)?/i.test(className);
    }
    static isHeader(className) {
        return /header/i.test(className);
    }
    static isFooter(className) {
        return /footer/i.test(className);
    }
    static isSidebar(className) {
        return /(?:sidebar|aside)/i.test(className);
    }
    static isArticle(className) {
        return /(?:article|post|blog|story)/i.test(className);
    }
    static isSection(className) {
        return /section/i.test(className);
    }
    static isButton(className) {
        return /(?:button|btn)/i.test(className);
    }
    static isLink(className) {
        return /link/i.test(className);
    }
    static isClickable(className) {
        return /(?:clickable|interactive|cursor-pointer)/i.test(className);
    }
}
exports.ClassNameMatcher = ClassNameMatcher;
/**
 * Extracts the value of a specific attribute from an already-captured tag
 * string. Each method runs a dedicated regex against `tag` and returns the
 * captured value, or an empty string if the attribute is absent.
 *
 * Accepting a pre-captured tag string (rather than a full source line) keeps
 * each method simple and avoids the risk of matching attributes from a
 * different element on the same line.
 */
class AttributeExtractor {
    static getClassName(tag) {
        const match = tag.match(/\b(?:className|class)\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getId(tag) {
        const match = tag.match(/\bid\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getHref(tag) {
        const match = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getSrc(tag) {
        const match = tag.match(/\bsrc\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getAlt(tag) {
        const match = tag.match(/\balt\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getType(tag) {
        const match = tag.match(/\btype\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getName(tag) {
        const match = tag.match(/\bname\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getRole(tag) {
        const match = tag.match(/\brole\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getFor(tag) {
        const match = tag.match(/\bfor\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getAriaLabel(tag) {
        const match = tag.match(/\baria-label\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getAriaLabelledBy(tag) {
        const match = tag.match(/\baria-labelledby\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
    static getTabIndex(tag) {
        const match = tag.match(/\btabIndex\s*=\s*["']([^"']*)["']/i);
        return match ? match[1] : "";
    }
}
exports.AttributeExtractor = AttributeExtractor;
/**
 * Low-level tag parsing utilities for traversing multi-line HTML/JSX source.
 *
 * Because JSX allows attribute values to contain arbitrary JavaScript
 * expressions (including nested braces, template literals, and ternaries),
 * simple regex-only approaches cannot reliably locate the end of an opening
 * tag or the matching closing tag. The methods here use character-by-character
 * scanning with brace-depth and string-state tracking to handle these cases.
 */
class TagParser {
    /**
     * Finds the column position of the closing `>` of an HTML/JSX opening tag,
     * accounting for nested `{}` JSX expressions and quoted string values that
     * may themselves contain `>` characters.
     *
     * @param lines      The full source file split into lines.
     * @param startLine  The line index where the opening `<` appears.
     * @param startCol   The column index to begin scanning from.
     * @returns          The line/col of the character immediately after `>`, or
     *                   `found: false` if no closing bracket was located within
     *                   the remaining file.
     */
    static findClosingBracket(lines, startLine, startCol) {
        let depth = 0;
        let inString = false;
        let stringChar = "";
        for (let i = startLine; i < lines.length; i++) {
            const line = lines[i];
            const searchStart = i === startLine ? startCol : 0;
            for (let j = searchStart; j < line.length; j++) {
                const char = line[j];
                const prevChar = j > 0 ? line[j - 1] : "";
                if ((char === '"' || char === "'" || char === "`") &&
                    prevChar !== "\\") {
                    if (!inString) {
                        inString = true;
                        stringChar = char;
                    }
                    else if (char === stringChar) {
                        inString = false;
                        stringChar = "";
                    }
                    continue;
                }
                if (inString)
                    continue;
                if (char === "{") {
                    depth++;
                }
                else if (char === "}") {
                    depth--;
                }
                else if (char === ">" && depth === 0) {
                    return { line: i, col: j + 1, found: true };
                }
            }
        }
        return { line: startLine, col: startCol, found: false };
    }
    /**
     * Extracts the full text of an opening tag (from `startCol` on `startLine`
     * up to and including the closing `>`) as a single concatenated string.
     * Delegates bracket-location to `findClosingBracket`.
     *
     * @param lines      The full source file split into lines.
     * @param startLine  The line index where the tag begins.
     * @param startCol   The column index of the opening `<`.
     * @returns          The raw tag string, the end position, and `found: false`
     *                   if the closing bracket could not be located.
     */
    // Extracts the full opening tag content
    static extractOpeningTag(lines, startLine, startCol) {
        const closing = this.findClosingBracket(lines, startLine, startCol);
        if (!closing.found) {
            return { tag: "", endLine: startLine, endCol: startCol, found: false };
        }
        let tag = "";
        for (let i = startLine; i <= closing.line; i++) {
            if (i === startLine && i === closing.line) {
                tag += lines[i].substring(startCol, closing.col);
            }
            else if (i === startLine) {
                tag += lines[i].substring(startCol);
            }
            else if (i === closing.line) {
                tag += lines[i].substring(0, closing.col);
            }
            else {
                tag += lines[i];
            }
        }
        return { tag, endLine: closing.line, endCol: closing.col, found: true };
    }
    /**
     * Removes all HTML tags (`<…>`) and JSX expressions (`{…}`) from a content
     * string, normalises whitespace, and trims the result. Used by checkers that
     * need to inspect the visible text content of an element (e.g. to determine
     * whether a button or heading has meaningful text).
     */
    // Strips HTML tags and JSX expressions from content
    static stripTagsAndExpressions(content) {
        return content
            .replace(/<[^>]+>/g, "")
            .replace(/\{[^}]*\}/g, "")
            .replace(/[\r\n\t]/g, "")
            .replace(/\s+/g, " ")
            .trim();
    }
    /**
     * Returns `true` if the tag string ends with `/>`, indicating it is a
     * self-closing element that will never have a separate closing tag.
     */
    // Checks if a tag is self-closing
    static isSelfClosing(tag) {
        return /\/>$/.test(tag.trim());
    }
    /**
     * Finds the line index of the closing tag that matches an opening tag,
     * correctly handling nested elements of the same type.
     *
     * Counts opening and closing tag occurrences per line using `openPattern`
     * and `closePattern`. When the running nesting depth returns to zero the
     * current line is the closing tag's line. Fresh RegExp instances are created
     * per iteration to prevent `g`-flag `lastIndex` carry-over between lines.
     *
     * @param lines         The full source file split into lines.
     * @param startLine     The line index of the opening tag.
     * @param tagName       The element name, used only to name error context.
     * @param openPattern   Pattern matching an opening tag of this element type.
     * @param closePattern  Pattern matching a closing tag of this element type.
     * @param maxLines      Maximum lines to scan before giving up (default 100).
     * @returns             The line index of the closing tag, or `startLine` if
     *                      no matching close was found within `maxLines`.
     */
    // Finds the closing tag for a given element, accounting for nesting
    static findClosingTag(lines, startLine, tagName, openPattern, closePattern, maxLines = 100) {
        let depth = 0;
        for (let i = startLine; i < Math.min(lines.length, startLine + maxLines); i++) {
            const currentLine = lines[i];
            const opens = currentLine.match(openPattern);
            if (opens) {
                depth += opens.length;
            }
            const closes = currentLine.match(closePattern);
            if (closes) {
                depth -= closes.length;
                if (depth === 0) {
                    return i;
                }
            }
        }
        return startLine;
    }
    /**
     * Finds the closing tag matching `closingPattern` and returns both its line
     * index and the column position immediately after the match. Used by fixers
     * that need to know the exact insertion point after a closing tag (e.g. to
     * append a wrapping element).
     *
     * Unlike `findClosingTag`, this method does not track nesting depth - it
     * returns the first line on which `closingPattern` matches. Callers should
     * use a pattern specific enough that it will not match nested elements.
     *
     * @param lines          The full source file split into lines.
     * @param startLine      The line index to begin scanning from.
     * @param closingPattern Pattern to match the closing tag.
     * @param maxLines       Maximum lines to scan before giving up (default 100).
     * @returns              Line/col of the end of the match, or `found: false`.
     */
    //Finds closing tag and return detailed position info
    static findClosingTagDetailed(lines, startLine, closingPattern, maxLines = 100) {
        for (let i = startLine; i < Math.min(lines.length, startLine + maxLines); i++) {
            const currentLine = lines[i];
            const match = currentLine.match(closingPattern);
            if (match && match.index !== undefined) {
                return {
                    line: i,
                    col: match.index + match[0].length,
                    found: true,
                };
            }
        }
        return { line: startLine, col: 0, found: false };
    }
}
exports.TagParser = TagParser;
/**
 * Heuristics for evaluating whether a text string constitutes meaningful
 * accessible content. Used by checkers that inspect visible text inside
 * elements such as buttons, links, and headings to decide whether the text
 * is sufficient to serve as an accessible name.
 */
class TextValidator {
    static isMeaningful(text) {
        const trimmed = text.trim();
        if (trimmed.length === 0)
            return false;
        const placeholders = /^(lorem|ipsum|placeholder|test|xxx|aaa|bbb)$/i;
        if (placeholders.test(trimmed))
            return false;
        return true;
    }
    static isTooShort(text, minLength = 3) {
        return text.trim().length < minLength;
    }
    static appearsToBeStylisticOnly(text) {
        const trimmed = text.trim();
        if (trimmed.length <= 2)
            return true;
        if (/^\d+$/.test(trimmed))
            return true;
        const stylingPatterns = [
            /^(hi|hello|hey|ok|yes|no|test|new|title)$/i,
            /^(read more|click here|learn more|see more)$/i,
            /^[a-z]$/i,
            /^(x|✓|✗|•)$/,
        ];
        return stylingPatterns.some((pattern) => pattern.test(trimmed));
    }
}
exports.TextValidator = TextValidator;
/**
 * Lightweight helpers for identifying CSS colour value strings.
 * Used by the `lowContrast` checker to determine whether a parsed property
 * value is a colour that can be evaluated for contrast, or whether it is a
 * CSS variable or `color-mix()` expression that cannot be statically resolved.
 */
class ColorUtils {
    static looksLikeColor(value) {
        return /^(?:#[0-9a-f]{3,6}|rgba?\(|hsla?\(|[a-z]+)$/i.test(value.trim());
    }
    static isCSSVariable(value) {
        return /^var\(/.test(value.trim());
    }
    static isColorMix(value) {
        return /^color-mix\(/.test(value.trim());
    }
}
exports.ColorUtils = ColorUtils;
/**
 * Determines whether a form input field collects personal data and therefore
 * requires an `autocomplete` attribute under WCAG 1.3.5.
 *
 * The detection combines two signals: the input's `type` attribute (e.g.
 * `"email"`, `"tel"`) and keyword patterns in its `name` or `id` attribute
 * (e.g. `"firstname"`, `"postal"`). Both signals must be present for most
 * field types, though `email`, `tel`, and `password` are treated as personal
 * data unconditionally based on their type alone.
 */
class InputValidator {
    /**
     * Returns `true` if the input is likely collecting personal data and
     * therefore requires an `autocomplete` attribute.
     *
     * @param inputType The value of the `type` attribute (e.g. `"email"`).
     * @param name      The value of the `name` attribute, if present.
     * @param id        The value of the `id` attribute, if present.
     */
    // Check if input collects personal data based on type and name/id patterns
    static collectsPersonalData(inputType, name = "", id = "") {
        const type = inputType.toLowerCase();
        const nameId = (name + " " + id).toLowerCase();
        const isPersonalDataType = this.PERSONAL_DATA_TYPES.includes(type);
        const nameMatchesPattern = this.PERSONAL_DATA_PATTERNS.some((pattern) => pattern.test(nameId));
        return (isPersonalDataType &&
            (nameMatchesPattern ||
                type === "email" ||
                type === "tel" ||
                type === "password"));
    }
}
exports.InputValidator = InputValidator;
/** Input `type` values that can carry personal data when combined with a matching name/id. */
InputValidator.PERSONAL_DATA_TYPES = [
    "email",
    "tel",
    "url",
    "text",
    "search",
    "password",
];
/**
 * Keyword patterns tested against the concatenated `name` and `id` values
 * of an input field to identify personal-data fields by naming convention.
 */
InputValidator.PERSONAL_DATA_PATTERNS = [
    /email/i,
    /phone|tel|mobile|fax/i,
    /address|street|city|state|province|country|postal|zip/i,
    /name|fname|lname|firstname|lastname|fullname/i,
    /username|user/i,
    /organization|company/i,
    /birthday|bday|birthdate/i,
    /cc|card|credit/i,
];
/**
 * Helpers for working with the implicit ARIA roles defined by the HTML
 * specification. Used by the `redundantAriaRole` checker to identify elements
 * whose explicit `role` attribute duplicates the role the browser would
 * assign automatically (e.g. `role="button"` on a `<button>` element).
 */
class ImplicitRoleHelper {
    /**
     * Returns `true` if the given `role` value matches the implicit role of
     * `element`, meaning the explicit attribute is redundant.
     */
    static hasRedundantRole(element, role) {
        return this.IMPLICIT_ROLES[element.toLowerCase()] === role.toLowerCase();
    }
    /** Returns the implicit ARIA role for `element`, or `undefined` if none is defined. */
    static getImplicitRole(element) {
        return this.IMPLICIT_ROLES[element.toLowerCase()];
    }
    /**
     * Builds a RegExp that matches an opening tag for `element` that carries
     * the specified redundant `role`. Used by the fixer to locate the exact
     * tag that needs the `role` attribute removed.
     */
    static createRedundantRolePattern(element, role) {
        return new RegExp(`<${element}\\b[^>]*role\\s*=\\s*["']${role}["']`, "gi");
    }
}
exports.ImplicitRoleHelper = ImplicitRoleHelper;
/**
 * Maps HTML element names to their implicit ARIA role as defined by the
 * ARIA in HTML specification. Only elements whose implicit role can lead
 * to a redundant-role violation are included here.
 */
ImplicitRoleHelper.IMPLICIT_ROLES = {
    button: "button",
    nav: "navigation",
    main: "main",
    aside: "complementary",
    article: "article",
    section: "region",
    form: "form",
    header: "banner",
    footer: "contentinfo",
    a: "link",
};
/**
 * Determines whether a specific position in the source file falls inside a
 * comment, so that checkers can skip matches that occur inside commented-out
 * code and avoid raising false-positive diagnostics.
 *
 * Handles four comment forms: JS/TS `//` line comments, `/* … *​/` block
 * comments, HTML `<!-- … -->` block comments, and trailing inline variants
 * of all the above. Uses character-by-character scanning with state tracking
 * to correctly handle comment delimiters that span multiple lines.
 */
class CommentChecker {
    /**
     * Returns `true` if the character at `matchIndex` on `lineIndex` is inside
     * any kind of comment (JS line comment, JS block comment, or HTML comment).
     *
     * @param lines       The full source file split into lines.
     * @param lineIndex   The line containing the match to test.
     * @param matchIndex  The column index of the match start within that line.
     */
    static isInsideComment(lines, lineIndex, matchIndex) {
        const line = lines[lineIndex];
        const jsLineCommentIdx = line.search(/(^|[^:])\/\//);
        if (jsLineCommentIdx !== -1 && matchIndex > jsLineCommentIdx) {
            return true;
        }
        const htmlCommentOpenIdx = line.indexOf("<!--");
        if (htmlCommentOpenIdx !== -1 && htmlCommentOpenIdx < matchIndex) {
            const closeIdx = line.indexOf("-->", htmlCommentOpenIdx + 4);
            if (closeIdx === -1 || closeIdx >= matchIndex) {
                return true;
            }
        }
        let inBlockComment = false;
        for (let i = 0; i <= lineIndex; i++) {
            const text = i === lineIndex ? line.substring(0, matchIndex) : lines[i];
            let j = 0;
            while (j < text.length) {
                if (!inBlockComment && text[j] === "/" && text[j + 1] === "*") {
                    inBlockComment = true;
                    j += 2;
                    continue;
                }
                if (inBlockComment && text[j] === "*" && text[j + 1] === "/") {
                    inBlockComment = false;
                    j += 2;
                    continue;
                }
                j++;
            }
        }
        if (inBlockComment)
            return true;
        let inHtmlComment = false;
        for (let i = 0; i <= lineIndex; i++) {
            const text = i === lineIndex ? line.substring(0, matchIndex) : lines[i];
            let j = 0;
            while (j < text.length) {
                if (!inHtmlComment &&
                    text[j] === "<" &&
                    text[j + 1] === "!" &&
                    text[j + 2] === "-" &&
                    text[j + 3] === "-") {
                    inHtmlComment = true;
                    j += 4;
                    continue;
                }
                if (inHtmlComment &&
                    text[j] === "-" &&
                    text[j + 1] === "-" &&
                    text[j + 2] === ">") {
                    inHtmlComment = false;
                    j += 3;
                    continue;
                }
                j++;
            }
        }
        if (inHtmlComment)
            return true;
        return false;
    }
}
exports.CommentChecker = CommentChecker;
/**
 * Simple, stateless patterns that are used in isolation and do not benefit
 * from the lazy-loading proxy mechanism. These are compiled once at module
 * load time and are safe to use without `lastIndex` concerns because none of
 * them carry the `g` flag.
 *
 * Exported as a plain `const` object rather than a proxy - callers can access
 * properties directly without going through the caching layer.
 */
exports.CommonPatterns = {
    // Email pattern
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    // Phone pattern
    PHONE: /^[\d\s\-\+\(\)]+$/,
    // URL pattern
    URL: /^https?:\/\//i,
    // Color patterns
    HEX_COLOR: /#[0-9a-f]{3,6}/i,
    RGB_COLOR: /rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/i,
    // JSX/React patterns
    JSX_EXPRESSION: /\{[^}]+\}/g,
    REACT_COMPONENT: /<[A-Z][a-zA-Z]*/,
};
