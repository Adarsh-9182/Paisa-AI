import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cn, formatINR, formatPercent, clamp, generateId } from "./index";

describe("cn (class names)", () => {
  it("merges class names", () => {
    assert.equal(cn("px-2", "py-1"), "px-2 py-1");
  });

  it("handles conditional classes", () => {
    assert.equal(cn("base", false && "hidden", "visible"), "base visible");
  });

  it("deduplicates tailwind classes", () => {
    const result = cn("p-2", "p-4");
    assert.equal(result, "p-4");
  });

  it("handles empty inputs", () => {
    assert.equal(cn(), "");
  });

  it("handles undefined and null", () => {
    assert.equal(cn("base", undefined, null), "base");
  });
});

describe("formatINR", () => {
  it("formats positive amounts", () => {
    const result = formatINR(50000);
    assert.ok(result.includes("50,000"));
    assert.ok(result.includes("₹"));
  });

  it("formats zero", () => {
    const result = formatINR(0);
    assert.ok(result.includes("₹"));
    assert.ok(result.includes("0"));
  });

  it("formats large amounts with Indian grouping", () => {
    const result = formatINR(1500000);
    assert.ok(result.includes("15,00,000"));
  });

  it("handles negative amounts", () => {
    const result = formatINR(-1000);
    assert.ok(result.includes("1,000"));
  });

  it("handles NaN", () => {
    assert.equal(formatINR(NaN), "₹0");
  });

  it("handles Infinity", () => {
    assert.equal(formatINR(Infinity), "₹0");
  });
});

describe("formatPercent", () => {
  it("formats whole numbers", () => {
    assert.equal(formatPercent(75), "75%");
  });

  it("formats with decimal places", () => {
    assert.equal(formatPercent(33.333, 1), "33.3%");
  });

  it("formats zero", () => {
    assert.equal(formatPercent(0), "0%");
  });

  it("formats 100%", () => {
    assert.equal(formatPercent(100), "100%");
  });

  it("handles values over 100", () => {
    assert.equal(formatPercent(150), "150%");
  });

  it("handles NaN", () => {
    assert.equal(formatPercent(NaN), "0%");
  });

  it("handles Infinity", () => {
    assert.equal(formatPercent(Infinity), "0%");
  });

  it("defaults to 0 decimal places", () => {
    assert.equal(formatPercent(33.7), "34%");
  });
});

describe("clamp", () => {
  it("returns value when within range", () => {
    assert.equal(clamp(5, 0, 10), 5);
  });

  it("clamps to min when below", () => {
    assert.equal(clamp(-5, 0, 10), 0);
  });

  it("clamps to max when above", () => {
    assert.equal(clamp(15, 0, 10), 10);
  });

  it("returns min when value equals min", () => {
    assert.equal(clamp(0, 0, 10), 0);
  });

  it("returns max when value equals max", () => {
    assert.equal(clamp(10, 0, 10), 10);
  });

  it("works with negative ranges", () => {
    assert.equal(clamp(-3, -5, -1), -3);
  });
});

describe("generateId", () => {
  it("generates string of requested length", () => {
    assert.equal(generateId(8).length, 8);
    assert.equal(generateId(32).length, 32);
  });

  it("uses default length of 16", () => {
    assert.equal(generateId().length, 16);
  });

  it("contains only lowercase alphanumeric chars", () => {
    const id = generateId(100);
    assert.match(id, /^[a-z0-9]+$/);
  });

  it("generates unique values", () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId()));
    assert.equal(ids.size, 100);
  });
});
