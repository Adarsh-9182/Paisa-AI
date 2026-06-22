import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, dummyVerify, validatePasswordStrength } from "./password";

describe("hashPassword", () => {
  it("produces a bcrypt hash", async () => {
    const hash = await hashPassword("TestPass123");
    assert.ok(hash.startsWith("$2a$") || hash.startsWith("$2b$"));
  });

  it("produces different hashes for the same password (salted)", async () => {
    const hash1 = await hashPassword("TestPass123");
    const hash2 = await hashPassword("TestPass123");
    assert.notEqual(hash1, hash2);
  });

  it("produces a hash at cost 12", async () => {
    const hash = await hashPassword("Password1");
    // bcrypt format: $2a$12$...
    assert.ok(hash.includes("$12$"));
  });
});

describe("verifyPassword", () => {
  it("returns true for correct password", async () => {
    const hash = await hashPassword("CorrectPassword1");
    const result = await verifyPassword("CorrectPassword1", hash);
    assert.equal(result, true);
  });

  it("returns false for incorrect password", async () => {
    const hash = await hashPassword("CorrectPassword1");
    const result = await verifyPassword("WrongPassword1", hash);
    assert.equal(result, false);
  });

  it("returns false for empty password", async () => {
    const hash = await hashPassword("SomePassword1");
    const result = await verifyPassword("", hash);
    assert.equal(result, false);
  });
});

describe("dummyVerify", () => {
  it("completes without error", async () => {
    await assert.doesNotReject(async () => {
      await dummyVerify();
    });
  });

  it("takes non-trivial time (constant-time defense)", async () => {
    const start = Date.now();
    await dummyVerify();
    const elapsed = Date.now() - start;
    // bcrypt at cost 12 should take some milliseconds
    assert.ok(elapsed > 5, `dummyVerify was too fast: ${elapsed}ms`);
  });
});

describe("validatePasswordStrength", () => {
  it("accepts a strong password", () => {
    const result = validatePasswordStrength("StrongPass1");
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
  });

  it("rejects password shorter than 8 chars", () => {
    const result = validatePasswordStrength("Abc1");
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes("8 characters")));
  });

  it("rejects password without uppercase", () => {
    const result = validatePasswordStrength("lowercase1");
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes("uppercase")));
  });

  it("rejects password without lowercase", () => {
    const result = validatePasswordStrength("UPPERCASE1");
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes("lowercase")));
  });

  it("rejects password without digit", () => {
    const result = validatePasswordStrength("NoDigitHere");
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes("digit")));
  });

  it("returns multiple errors for very weak password", () => {
    const result = validatePasswordStrength("ab");
    assert.equal(result.valid, false);
    assert.ok(result.errors.length >= 3);
  });

  it("accepts password with special characters", () => {
    const result = validatePasswordStrength("P@ssw0rd!");
    assert.equal(result.valid, true);
  });

  it("accepts exactly 8 character password", () => {
    const result = validatePasswordStrength("Abcdef1!");
    assert.equal(result.valid, true);
  });
});
