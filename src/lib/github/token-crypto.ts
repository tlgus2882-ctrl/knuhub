// GitHub tokens are stored encrypted (AES-256-GCM) with a key only the server has (#113), so a leaked
// database dump alone does not give access to students' repositories.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** The 32-byte key, from GITHUB_TOKEN_KEY (base64), or null when it is not set up. */
export function tokenKey(env: string | undefined = process.env.GITHUB_TOKEN_KEY): Buffer | null {
  if (!env) return null;
  const key = Buffer.from(env, "base64");
  return key.length === 32 ? key : null;
}

/** `iv.tag.ciphertext`, each base64. */
export function encryptToken(token: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((b) => b.toString("base64")).join(".");
}

/** The token, or null when the value was not made with this key (or was changed). */
export function decryptToken(value: string, key: Buffer): string | null {
  const [iv, tag, encrypted] = value.split(".").map((part) => Buffer.from(part, "base64"));
  if (!iv || !tag || !encrypted) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
