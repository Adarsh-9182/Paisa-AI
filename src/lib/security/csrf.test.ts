import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateCsrfToken, verifyCsrfToken, isOriginAllowed } from "./csrf";

describe("generateCsrfToken", () => {
  it("generates a hex string", () => {
    const token = generateCsrfToken();
    assert.match(token, /^[0-9a-f]+$/);
  });

  it("generates token of correct length (2 hex chars per byte)", () => {
    const token = generateCsrfToken(16);
    assert.equal(token.length, 32);
  });

  it("defaults to 32 bytes (64 hex chars)", () => {
    const token = generateCsrfToken();
    assert.equal(token.length, 64);
  });

  it("generates unique tokens", () => {
    const tokens = new Set(Array.from({ length: 100 }, () => generateCsrfToken()));
    assert.equal(tokens.size, 100);
  });
});

describe("verifyCsrfToken", () => {
  it("returns true for matching tokens", () => {
    const token = generateCsrfToken();
    assert.equal(verifyCsrfToken(token, token), true);
  });

  it("returns false for non-matching tokens", () => {
    const token1 = generateCsrfToken();
    const token2 = generateCsrfToken();
    assert.equal(verifyCsrfToken(token1, token2), false);
  });

  it("returns false for empty token", () => {
    assert.equal(verifyCsrfToken("", "abc"), false);
  });

  it("returns false for empty expected", () => {
    assert.equal(verifyCsrfToken("abc", ""), false);
  });

  it("returns false for different lengths", () => {
    assert.equal(verifyCsrfToken("short", "a-longer-string"), false);
  });

  it("is case-sensitive", () => {
    assert.equal(verifyCsrfToken("abcdef", "ABCDEF"), false);
  });
});

describe("isOriginAllowed", () => {
  const allowedOrigins = ["http://localhost:3000", "https://paisa.app"];

  it("returns true for an allowed origin", () => {
    assert.equal(isOriginAllowed("http://localhost:3000", allowedOrigins), true);
  });

  it("returns true for another allowed origin", () => {
    assert.equal(isOriginAllowed("https://paisa.app", allowedOrigins), true);
  });

  it("returns false for a disallowed origin", () => {
    assert.equal(isOriginAllowed("https://evil.com", allowedOrigins), false);
  });

  it("returns false for null origin", () => {
    assert.equal(isOriginAllowed(null, allowedOrigins), false);
  });

  it("returns false for empty allowed list", () => {
    assert.equal(isOriginAllowed("http://localhost:3000", []), false);
  });

  it("handles trailing slashes", () => {
    assert.equal(isOriginAllowed("http://localhost:3000/", allowedOrigins), true);
  });

  it("does not allow subdomains", () => {
    assert.equal(isOriginAllowed("https://sub.paisa.app", allowedOrigins), false);
  });

  it("is case-sensitive for origins", () => {
    assert.equal(isOriginAllowed("HTTP://LOCALHOST:3000", allowedOrigins), false);
  });
});
