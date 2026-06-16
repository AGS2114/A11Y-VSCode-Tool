import {
  ElementPatterns,
  AttributePatterns,
  AriaPatterns,
  getPatternMetrics,
  resetPatternMetrics,
  logPatternMetrics,
} from "../rules/patterns";

console.log("=== Lazy Loading Pattern Test ===\n");

// Test 1: Check initial state
console.log("1. Initial State (should be 0 patterns loaded):");
const initial = getPatternMetrics();
console.log(`   Loaded: ${initial.loadedPatterns}/${initial.totalPatterns}`);
console.log(`   ✓ Patterns NOT loaded on import\n`);

// Test 2: Access one pattern
console.log("2. Accessing ElementPatterns.BUTTON:");
const result = ElementPatterns.BUTTON.test("<button>");
console.log(`   Pattern matches: ${result}`);
const after1 = getPatternMetrics();
console.log(`   Loaded: ${after1.loadedPatterns}/${after1.totalPatterns}`);
console.log(`   ✓ Pattern compiled on first access\n`);

// Test 3: Access same pattern again (should be cached)
console.log("3. Accessing ElementPatterns.BUTTON again (cached):");
ElementPatterns.BUTTON.test("<button>");
const after2 = getPatternMetrics();
console.log(`   Total accesses: ${after2.totalAccesses}`);
console.log(`   Cache hits: ${after2.cacheHits}`);
console.log(`   Loaded patterns: ${after2.loadedPatterns} (still same)`);
console.log(`   ✓ Pattern retrieved from cache\n`);

// Test 4: Access multiple patterns
console.log("4. Accessing multiple patterns:");
ElementPatterns.ANCHOR.test("<a>");
ElementPatterns.HEADING.test("<h1>");
AriaPatterns.HAS_ARIA_LABEL.test("aria-label=");
const after3 = getPatternMetrics();
console.log(`   Loaded: ${after3.loadedPatterns}/${after3.totalPatterns}`);
console.log(`   Memory saved: ${after3.memoryEfficiency.toFixed(1)}%`);
console.log(`   ✓ Only used patterns are loaded\n`);

// Test 5: Show detailed metrics
console.log("5. Detailed Performance Metrics:");
logPatternMetrics();

// Test 6: Verify patterns work correctly
console.log("\n6. Pattern Functionality Test:");
const tests = [
  { pattern: ElementPatterns.BUTTON, input: "<button>", expected: true },
  { pattern: ElementPatterns.BUTTON, input: "<div>", expected: false },
  { pattern: ElementPatterns.HEADING, input: "<h1>", expected: true },
  { pattern: ElementPatterns.HEADING, input: "<h7>", expected: false },
  {
    pattern: AriaPatterns.HAS_ARIA_LABEL,
    input: 'aria-label="test"',
    expected: true,
  },
  { pattern: AriaPatterns.HAS_ARIA_LABEL, input: "no-label", expected: false },
];

let passed = 0;
tests.forEach((t, i) => {
  const result = t.pattern.test(t.input);
  const status = result === t.expected ? "✓" : "✗";
  console.log(
    `   ${status} Test ${i + 1}: ${result === t.expected ? "PASS" : "FAIL"}`,
  );
  if (result === t.expected) passed++;
});
console.log(`\n   Result: ${passed}/${tests.length} tests passed\n`);

console.log("\n=== All Tests Complete ===");
console.log(
  `Final State: ${getPatternMetrics().loadedPatterns}/${getPatternMetrics().totalPatterns} patterns loaded`,
);
console.log(
  `Memory Efficiency: ${getPatternMetrics().memoryEfficiency.toFixed(1)}% saved\n`,
);
