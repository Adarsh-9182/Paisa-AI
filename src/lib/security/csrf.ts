import { timingSafeEqual } from "crypto";

/**
 * Generate a random CSRF token (hex string).
 */
export function generateCsrfToken(bytes: number = 32): string {
  const array = new Uint8Array(bytes);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Verify a CSRF token using timing-safe comparison.
 * Returns true if the tokens match.
 */
export function verifyCsrfToken(token: string, expected: string): boolean {
  if (!token || !expected) return false;
  if (token.length !== expected.length) return false;

  const tokenBuf = Buffer.from(token, "utf-8");
  const expectedBuf = Buffer.from(expected, "utf-8");

  return timingSafeEqual(tokenBuf, expectedBuf);
}

/**
 * Validate that the request origin is allowed.
 */
export function isOriginAllowed(origin: string | null, allowedOrigins: string[]): boolean {
  if (!origin) return false;
  return allowedOrigins.some((allowed) => {
    const normalizedAllowed = allowed.replace(/\/$/, "");
    const normalizedOrigin = origin.replace(/\/$/, "");
    return normalizedAllowed === normalizedOrigin;
  });
}
