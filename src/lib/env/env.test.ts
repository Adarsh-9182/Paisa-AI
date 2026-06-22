import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateEnv } from "./index";

const validEnv = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/paisa",
  AUTH_SECRET: "a-very-long-secret-that-is-at-least-32-chars-long",
  S3_REGION: "ap-south-1",
  S3_BUCKET: "paisa-documents",
  S3_ACCESS_KEY_ID: "AKIAIOSFODNN7EXAMPLE",
  S3_SECRET_ACCESS_KEY: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

describe("validateEnv", () => {
  it("validates a correct environment", () => {
    const result = validateEnv(validEnv);
    assert.equal(result.DATABASE_URL, validEnv.DATABASE_URL);
    assert.equal(result.S3_REGION, "ap-south-1");
    assert.equal(result.S3_BUCKET, "paisa-documents");
  });

  it("throws on missing DATABASE_URL", () => {
    const env = { ...validEnv, DATABASE_URL: undefined };
    assert.throws(() => validateEnv(env as unknown as Record<string, string>), /DATABASE_URL/);
  });

  it("throws on invalid DATABASE_URL", () => {
    const env = { ...validEnv, DATABASE_URL: "not-a-url" };
    assert.throws(() => validateEnv(env), /DATABASE_URL/);
  });

  it("throws on short AUTH_SECRET", () => {
    const env = { ...validEnv, AUTH_SECRET: "too-short" };
    assert.throws(() => validateEnv(env), /AUTH_SECRET/);
  });

  it("throws on missing S3_REGION", () => {
    const env = { ...validEnv, S3_REGION: "" };
    assert.throws(() => validateEnv(env), /S3_REGION/);
  });

  it("throws on missing S3_BUCKET", () => {
    const env = { ...validEnv, S3_BUCKET: "" };
    assert.throws(() => validateEnv(env), /S3_BUCKET/);
  });

  it("throws on missing S3_ACCESS_KEY_ID", () => {
    const env = { ...validEnv, S3_ACCESS_KEY_ID: "" };
    assert.throws(() => validateEnv(env), /S3_ACCESS_KEY_ID/);
  });

  it("throws on missing NEXT_PUBLIC_APP_URL", () => {
    const env = { ...validEnv, NEXT_PUBLIC_APP_URL: undefined };
    assert.throws(
      () => validateEnv(env as unknown as Record<string, string>),
      /NEXT_PUBLIC_APP_URL/
    );
  });

  it("accepts optional DIRECT_URL when provided", () => {
    const env = { ...validEnv, DIRECT_URL: "postgresql://direct@localhost:5432/paisa" };
    const result = validateEnv(env);
    assert.equal(result.DIRECT_URL, env.DIRECT_URL);
  });

  it("transforms AUTH_TRUST_HOST to boolean", () => {
    const env = { ...validEnv, AUTH_TRUST_HOST: "true" };
    const result = validateEnv(env);
    assert.equal(result.AUTH_TRUST_HOST, true);
  });

  it("transforms ALLOWED_ORIGINS to array", () => {
    const env = { ...validEnv, ALLOWED_ORIGINS: "http://localhost:3000, https://paisa.app" };
    const result = validateEnv(env);
    assert.deepEqual(result.ALLOWED_ORIGINS, ["http://localhost:3000", "https://paisa.app"]);
  });

  it("defaults ALLOWED_ORIGINS to empty array", () => {
    const result = validateEnv(validEnv);
    assert.deepEqual(result.ALLOWED_ORIGINS, []);
  });

  it("allows empty S3_ENDPOINT", () => {
    const env = { ...validEnv, S3_ENDPOINT: "" };
    const result = validateEnv(env);
    assert.equal(result.S3_ENDPOINT, "");
  });

  it("validates S3_ENDPOINT when provided", () => {
    const env = { ...validEnv, S3_ENDPOINT: "https://s3.custom.endpoint" };
    const result = validateEnv(env);
    assert.equal(result.S3_ENDPOINT, env.S3_ENDPOINT);
  });

  it("transforms S3_FORCE_PATH_STYLE to boolean", () => {
    const env = { ...validEnv, S3_FORCE_PATH_STYLE: "true" };
    const result = validateEnv(env);
    assert.equal(result.S3_FORCE_PATH_STYLE, true);
  });
});
