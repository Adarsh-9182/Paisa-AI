import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loginSchema, signupSchema, forgotPasswordSchema, resetPasswordSchema } from "./index";

describe("loginSchema", () => {
  it("accepts valid login input", () => {
    const result = loginSchema.safeParse({
      email: "user@example.com",
      password: "anything",
    });
    assert.equal(result.success, true);
  });

  it("rejects invalid email", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "password",
    });
    assert.equal(result.success, false);
  });

  it("rejects empty password", () => {
    const result = loginSchema.safeParse({
      email: "user@example.com",
      password: "",
    });
    assert.equal(result.success, false);
  });

  it("rejects missing email", () => {
    const result = loginSchema.safeParse({
      password: "password",
    });
    assert.equal(result.success, false);
  });
});

describe("signupSchema", () => {
  const validSignup = {
    name: "Test User",
    email: "user@example.com",
    password: "StrongPass1",
    confirmPassword: "StrongPass1",
  };

  it("accepts valid signup input", () => {
    const result = signupSchema.safeParse(validSignup);
    assert.equal(result.success, true);
  });

  it("rejects mismatched passwords", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      confirmPassword: "DifferentPass1",
    });
    assert.equal(result.success, false);
  });

  it("rejects short name", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      name: "A",
    });
    assert.equal(result.success, false);
  });

  it("rejects password without uppercase", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      password: "nouppercase1",
      confirmPassword: "nouppercase1",
    });
    assert.equal(result.success, false);
  });

  it("rejects password without lowercase", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      password: "NOLOWERCASE1",
      confirmPassword: "NOLOWERCASE1",
    });
    assert.equal(result.success, false);
  });

  it("rejects password without digit", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      password: "NoDigitHere",
      confirmPassword: "NoDigitHere",
    });
    assert.equal(result.success, false);
  });

  it("rejects password shorter than 8 chars", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      password: "Abc1",
      confirmPassword: "Abc1",
    });
    assert.equal(result.success, false);
  });

  it("rejects name longer than 100 chars", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      name: "A".repeat(101),
    });
    assert.equal(result.success, false);
  });
});

describe("forgotPasswordSchema", () => {
  it("accepts valid email", () => {
    const result = forgotPasswordSchema.safeParse({ email: "user@example.com" });
    assert.equal(result.success, true);
  });

  it("rejects invalid email", () => {
    const result = forgotPasswordSchema.safeParse({ email: "not-email" });
    assert.equal(result.success, false);
  });
});

describe("resetPasswordSchema", () => {
  const validReset = {
    token: "valid-token-here",
    password: "NewPass123",
    confirmPassword: "NewPass123",
  };

  it("accepts valid reset input", () => {
    const result = resetPasswordSchema.safeParse(validReset);
    assert.equal(result.success, true);
  });

  it("rejects empty token", () => {
    const result = resetPasswordSchema.safeParse({
      ...validReset,
      token: "",
    });
    assert.equal(result.success, false);
  });

  it("rejects mismatched passwords", () => {
    const result = resetPasswordSchema.safeParse({
      ...validReset,
      confirmPassword: "Different1",
    });
    assert.equal(result.success, false);
  });

  it("rejects weak password", () => {
    const result = resetPasswordSchema.safeParse({
      ...validReset,
      password: "weak",
      confirmPassword: "weak",
    });
    assert.equal(result.success, false);
  });
});
