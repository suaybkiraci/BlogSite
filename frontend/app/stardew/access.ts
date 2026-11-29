import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Password gate for /stardew. The password lives only on the server, in the
 * STARDEW_PASSWORD environment variable; it never reaches the browser bundle.
 * After a correct guess the browser gets an httpOnly cookie holding a hash of it.
 */

export const ACCESS_COOKIE = "stardew_access";
export const ACCESS_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const hash = (value: string) => createHash("sha256").update(`stardew:${value}`).digest("hex");

export function isPasswordConfigured() {
  return Boolean(process.env.STARDEW_PASSWORD);
}

export function accessToken(): string | null {
  const password = process.env.STARDEW_PASSWORD;
  return password ? hash(password) : null;
}

export function passwordMatches(input: string): boolean {
  const expected = accessToken();
  if (!expected) return false;
  return timingSafeEqual(Buffer.from(hash(input)), Buffer.from(expected));
}

export async function hasAccess(): Promise<boolean> {
  const expected = accessToken();
  if (!expected) return false;
  const value = (await cookies()).get(ACCESS_COOKIE)?.value;
  return !!value && value.length === expected.length && timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}
