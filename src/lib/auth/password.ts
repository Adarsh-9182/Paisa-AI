import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

/**
 * Hash a password with bcrypt at cost 12.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Verify a password against a hash. Uses bcrypt.compare which is timing-safe.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Perform a dummy password verify to prevent timing-based user enumeration.
 * Call this when the user is not found so the response time is similar
 * to a valid user with a wrong password.
 */
export async function dummyVerify(): Promise<void> {
  const dummyHash = "$2a$12$LJ3m4sMKfV4YAvOgbR5qOeW8kNlR5L3RH8F9vO8jJ3XcY/MsKnVGC";
  await bcrypt.compare("dummy-password", dummyHash);
}

/**
 * Validate password strength requirements.
 * - At least 8 characters
 * - Contains uppercase, lowercase, and a digit
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters");
  }
  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain an uppercase letter");
  }
  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain a lowercase letter");
  }
  if (!/\d/.test(password)) {
    errors.push("Password must contain a digit");
  }

  return { valid: errors.length === 0, errors };
}
