import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getSecurityHeaders } from "./headers";

describe("getSecurityHeaders", () => {
  it("returns default security headers", () => {
    const headers = getSecurityHeaders();
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
    assert.equal(headers["X-Frame-Options"], "DENY");
    assert.equal(headers["X-XSS-Protection"], "1; mode=block");
    assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin");
    assert.equal(headers["Permissions-Policy"], "camera=(), microphone=(), geolocation=()");
  });

  it("does not include HSTS by default", () => {
    const headers = getSecurityHeaders();
    assert.equal(headers["Strict-Transport-Security"], undefined);
  });

  it("includes HSTS when requested", () => {
    const headers = getSecurityHeaders({ includeHSTS: true });
    assert.equal(
      headers["Strict-Transport-Security"],
      "max-age=31536000; includeSubDomains"
    );
  });

  it("does not include CSP by default", () => {
    const headers = getSecurityHeaders();
    assert.equal(headers["Content-Security-Policy"], undefined);
  });

  it("includes CSP with nonce when provided", () => {
    const headers = getSecurityHeaders({ cspNonce: "test-nonce-123" });
    const csp = headers["Content-Security-Policy"];
    assert.ok(csp);
    assert.ok(csp.includes("'nonce-test-nonce-123'"));
    assert.ok(csp.includes("default-src 'self'"));
    assert.ok(csp.includes("frame-ancestors 'none'"));
  });

  it("CSP includes script-src with nonce", () => {
    const headers = getSecurityHeaders({ cspNonce: "abc" });
    const csp = headers["Content-Security-Policy"]!;
    assert.ok(csp.includes("script-src 'self' 'nonce-abc'"));
  });

  it("CSP allows inline styles", () => {
    const headers = getSecurityHeaders({ cspNonce: "abc" });
    const csp = headers["Content-Security-Policy"]!;
    assert.ok(csp.includes("style-src 'self' 'unsafe-inline'"));
  });

  it("can include both HSTS and CSP", () => {
    const headers = getSecurityHeaders({ includeHSTS: true, cspNonce: "nonce" });
    assert.ok(headers["Strict-Transport-Security"]);
    assert.ok(headers["Content-Security-Policy"]);
  });
});
