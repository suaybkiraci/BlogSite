"use server";

import { accessToken, hasAccess } from "./access";

/**
 * Server actions for the planner. The browser never talks to the API directly: these run on the
 * Next.js server, check the visitor's Stardew cookie, then forward the access token to the backend.
 */

export type Task = { id: number; day: string; time: string | null; text: string; done: boolean; created_at: string };
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

async function call<T>(path: string, init: RequestInit = {}): Promise<Result<T>> {
  if (!(await hasAccess())) return { ok: false, error: "Oturumun kapanmış, sayfayı yenileyip parolayı tekrar gir." };
  try {
    const res = await fetch(`${API_URL}/stardew/tasks${path}`, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", "X-Stardew-Access": accessToken()!, ...init.headers },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const detail = typeof body?.detail === "string" ? body.detail : "Kaydedilemedi, tekrar dener misin?";
      return { ok: false, error: detail };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, error: "Sunucuya ulaşılamadı, tekrar dener misin?" };
  }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function listTasks(start: string, end: string) {
  if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) return { ok: false, error: "Geçersiz tarih" } as const;
  return call<Task[]>(`/?start=${start}&end=${end}`);
}

export async function addTask(day: string, text: string, time: string | null) {
  return call<Task>("/", { method: "POST", body: JSON.stringify({ day, text, time: time || null }) });
}

export async function setTaskDone(id: number, done: boolean) {
  return call<Task>(`/${Number(id)}`, { method: "PATCH", body: JSON.stringify({ done }) });
}

export async function deleteTask(id: number) {
  return call<{ deleted: number }>(`/${Number(id)}`, { method: "DELETE" });
}

/** Delete the completed tasks of a day or week. */
export async function clearDoneTasks(start: string, end: string) {
  if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) return { ok: false, error: "Geçersiz tarih" } as const;
  return call<{ deleted: number }>(`/done?start=${start}&end=${end}`, { method: "DELETE" });
}
