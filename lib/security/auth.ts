import { crypto } from "./crypto-polyfill";

/**
 * Masks full name for privacy (e.g. "Nguyễn Văn A" -> "Nguyễn V***")
 */
export function maskFullName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    const first = parts[0];
    if (first.length <= 2) return first + "***";
    return first.slice(0, 2) + "***";
  }
  const last = parts[parts.length - 1];
  const firstParts = parts.slice(0, parts.length - 1).join(" ");
  const maskedLast = last.charAt(0) + "***";
  return `${firstParts} ${maskedLast}`;
}

/**
 * Masks email for privacy (e.g. "nguyenvana@gmail.com" -> "n***a@gmail.com")
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***@gmail.com";

  if (local.length <= 2) {
    return `${local.charAt(0)}***@${domain}`;
  }
  return `${local.charAt(0)}***${local.charAt(local.length - 1)}@${domain}`;
}

/**
 * Masks Vietnam phone number for privacy (e.g. "0912345678" -> "09******78")
 */
export function maskPhone(phone: string): string {
  const cleaned = phone.replace(/\s+/g, "");
  if (cleaned.length < 8) return "09******";
  return `${cleaned.slice(0, 2)}******${cleaned.slice(-2)}`;
}

/**
 * Generates a secure random session token or request ID.
 */
export function generateSecureToken(): string {
  const nodeCrypto = require("crypto");
  return nodeCrypto.randomBytes(24).toString("hex");
}

/**
 * Verifies admin password hash or session token.
 */
export function verifyAdminPassword(password: string): boolean {
  const expectedPassword = process.env.ADMIN_PASSWORD || "adminsecret123";
  const nodeCrypto = require("crypto");
  
  const bufA = Buffer.from(password);
  const bufB = Buffer.from(expectedPassword);
  
  if (bufA.length !== bufB.length) return false;
  return nodeCrypto.timingSafeEqual(bufA, bufB);
}
