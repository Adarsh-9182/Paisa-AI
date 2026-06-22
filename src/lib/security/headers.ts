export interface SecurityHeaders {
  "X-Content-Type-Options": string;
  "X-Frame-Options": string;
  "X-XSS-Protection": string;
  "Referrer-Policy": string;
  "Permissions-Policy": string;
  "Strict-Transport-Security"?: string;
  "Content-Security-Policy"?: string;
}

/**
 * Generate security headers for responses.
 */
export function getSecurityHeaders(opts?: {
  includeHSTS?: boolean;
  cspNonce?: string;
}): SecurityHeaders {
  const headers: SecurityHeaders = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };

  if (opts?.includeHSTS) {
    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  }

  if (opts?.cspNonce) {
    headers["Content-Security-Policy"] = [
      `default-src 'self'`,
      `script-src 'self' 'nonce-${opts.cspNonce}'`,
      `style-src 'self' 'unsafe-inline'`,
      `img-src 'self' data: blob:`,
      `font-src 'self'`,
      `connect-src 'self'`,
      `frame-ancestors 'none'`,
    ].join("; ");
  }

  return headers;
}
