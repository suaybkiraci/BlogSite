"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, ACCESS_MAX_AGE, accessToken, passwordMatches } from "./access";

export type UnlockState = { error: string };

export async function unlock(_prev: UnlockState, formData: FormData): Promise<UnlockState> {
  const input = String(formData.get("password") ?? "").trim();

  // Slow down guessing a short numeric password
  await new Promise((resolve) => setTimeout(resolve, 600));

  if (!passwordMatches(input)) {
    return { error: "Parola yanlış, bir daha dene." };
  }

  (await cookies()).set(ACCESS_COOKIE, accessToken()!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/stardew",
    maxAge: ACCESS_MAX_AGE,
  });
  // Only ever send the visitor back inside /stardew
  const next = String(formData.get("next") ?? "");
  redirect(/^\/stardew(\/[a-z-]+)?$/.test(next) ? next : "/stardew");
}
