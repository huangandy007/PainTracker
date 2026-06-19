import type { CreatePainRequest, CreatePainResponse, TodayCountResponse } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:57080";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    return data as T;
  }
  return data as T;
}

/** POST /api/pains — create a new pain point. */
export async function createPain(
  req: CreatePainRequest
): Promise<CreatePainResponse & { error?: string }> {
  return request<CreatePainResponse & { error?: string }>("/api/pains", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

/** GET /api/pains/today-count — get today's max sequence number. */
export async function getTodayPainCount(): Promise<TodayCountResponse> {
  return request<TodayCountResponse>("/api/pains/today-count");
}
