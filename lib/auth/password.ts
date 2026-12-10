import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback) as (
  password: string | Buffer,
  salt: string | Buffer,
  keyLength: number
) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
}

export async function verifyPassword(
  password: string,
  storedPassword: string
): Promise<{ valid: boolean; needsRehash: boolean }> {
  const [algorithm, encodedSalt, encodedKey] = storedPassword.split("$");

  if (algorithm === "scrypt" && encodedSalt && encodedKey) {
    const salt = Buffer.from(encodedSalt, "base64url");
    const expected = Buffer.from(encodedKey, "base64url");
    if (salt.length === 0 || expected.length !== 64) return { valid: false, needsRehash: false };
    const actual = await scrypt(password, salt, expected.length);
    return { valid: timingSafeEqual(actual, expected), needsRehash: false };
  }

  const candidate = Buffer.from(password);
  const legacy = Buffer.from(storedPassword);
  const valid = candidate.length === legacy.length && timingSafeEqual(candidate, legacy);
  return { valid, needsRehash: valid };
}
