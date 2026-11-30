import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

// The version identifies both the algorithm and its work factors, so they can
// be upgraded later without making existing passwords unreadable.
const derive = promisify(scrypt);
const options = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummySalt = Buffer.alloc(16);
const dummyHash = Buffer.alloc(32);

export function validNewPassword(password) {
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > 1024) return false;
  const length = [...password].length;
  return length >= 15 && length <= 256;
}

export async function hashPassword(password) {
  if (!validNewPassword(password)) throw new TypeError("Invalid password");
  const salt = randomBytes(16);
  const hash = await derive(password, salt, 32, options);
  return `scrypt-v1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password, encoded) {
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > 1024) return false;
  const parts = typeof encoded === "string" ? encoded.split("$") : [];
  const valid = parts.length === 3 && parts[0] === "scrypt-v1"
    && /^[A-Za-z0-9_-]{22}$/.test(parts[1]) && /^[A-Za-z0-9_-]{43}$/.test(parts[2]);
  const salt = valid ? Buffer.from(parts[1], "base64url") : dummySalt;
  const expected = valid ? Buffer.from(parts[2], "base64url") : dummyHash;
  const actual = await derive(password, salt, 32, options);
  return valid && timingSafeEqual(actual, expected);
}
