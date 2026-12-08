import crypto from "crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

const RAW_KEY =
  process.env.ENCRYPTION_KEY || "hc-default-encryption-key-logrono-ecuador-32";

function getAesKey(): Buffer {
  return crypto.createHash("sha256").update(RAW_KEY).digest();
}

export function encryptSensitive(plainText: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAesKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSensitive(cipherText: string): string {
  const parts = cipherText.split(":");
  if (parts.length !== 3) return cipherText;
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getAesKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, (ch) => (ch === "<" ? "&lt;" : "&gt;"))
    .trim();
}

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

export function validatePasswordPolicy(password: string): PasswordValidationResult {
  const errors: string[] = [];
  if (password.length < 8) errors.push("Mínimo 8 caracteres");
  if (!/[A-Z]/.test(password)) errors.push("Al menos una letra mayúscula");
  if (!/[a-z]/.test(password)) errors.push("Al menos una letra minúscula");
  if (!/[0-9]/.test(password)) errors.push("Al menos un número");
  if (!/[^A-Za-z0-9]/.test(password))
    errors.push("Al menos un carácter especial (!@#$%^&*)");
  return { valid: errors.length === 0, errors };
}

export async function getRequestClientInfo(): Promise<{
  ipAddress: string;
  userAgent: string;
}> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    const ipAddress =
      (forwarded ? forwarded.split(",")[0].trim() : h.get("x-real-ip")) ||
      "127.0.0.1";
    const userAgent = h.get("user-agent") || "unknown";
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: "127.0.0.1", userAgent: "system" };
  }
}

export async function checkRateLimit(
  key: string,
  maxRequests = 20,
  windowMs = 60_000
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const now = new Date();
  const existing = await prisma.rateLimitEntry.findUnique({ where: { key } });

  if (!existing || existing.resetAt <= now) {
    const resetAt = new Date(now.getTime() + windowMs);
    await prisma.rateLimitEntry.upsert({
      where: { key },
      update: { count: 1, resetAt },
      create: { key, count: 1, resetAt },
    });
    return { allowed: true, remaining: maxRequests - 1, resetAt };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  const updated = await prisma.rateLimitEntry.update({
    where: { key },
    data: { count: { increment: 1 } },
  });

  return {
    allowed: true,
    remaining: Math.max(maxRequests - updated.count, 0),
    resetAt: updated.resetAt,
  };
}
