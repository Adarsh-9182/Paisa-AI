import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createMemoryRateLimiter } from "./rate-limit";

describe("createMemoryRateLimiter", () => {
  it("allows requests under the limit", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 5, windowMs: 60000 });
    const result = await limiter.check("user-1");
    assert.equal(result.allowed, true);
    assert.equal(result.remaining, 4);
  });

  it("decrements remaining count per request", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 3, windowMs: 60000 });
    const r1 = await limiter.check("user-1");
    const r2 = await limiter.check("user-1");
    const r3 = await limiter.check("user-1");

    assert.equal(r1.remaining, 2);
    assert.equal(r2.remaining, 1);
    assert.equal(r3.remaining, 0);
  });

  it("blocks requests over the limit", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 2, windowMs: 60000 });
    await limiter.check("user-1");
    await limiter.check("user-1");
    const result = await limiter.check("user-1");

    assert.equal(result.allowed, false);
    assert.equal(result.remaining, 0);
  });

  it("tracks different keys independently", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 1, windowMs: 60000 });
    const r1 = await limiter.check("user-1");
    const r2 = await limiter.check("user-2");

    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
  });

  it("resets window after windowMs expires", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 1, windowMs: 50 });
    await limiter.check("user-1");

    // Wait for window to expire
    await new Promise((resolve) => setTimeout(resolve, 60));

    const result = await limiter.check("user-1");
    assert.equal(result.allowed, true);
    assert.equal(result.remaining, 0);
  });

  it("provides correct resetAt timestamp", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 5, windowMs: 60000 });
    const before = Date.now();
    const result = await limiter.check("user-1");

    assert.ok(result.resetAt >= before + 60000);
    assert.ok(result.resetAt <= before + 60000 + 100); // small tolerance
  });

  it("reset() clears a key's state", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 1, windowMs: 60000 });
    await limiter.check("user-1");

    // Should be blocked now
    const blocked = await limiter.check("user-1");
    assert.equal(blocked.allowed, false);

    // Reset
    await limiter.reset("user-1");

    // Should be allowed again
    const afterReset = await limiter.check("user-1");
    assert.equal(afterReset.allowed, true);
  });

  it("handles single request limit", async () => {
    const limiter = createMemoryRateLimiter({ maxRequests: 1, windowMs: 60000 });
    const r1 = await limiter.check("key");
    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 0);

    const r2 = await limiter.check("key");
    assert.equal(r2.allowed, false);
  });
});
