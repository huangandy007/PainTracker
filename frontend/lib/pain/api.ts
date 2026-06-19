import type { CreatePainRequest, CreatePainResponse, TodayCountResponse, PainPoint } from "./types";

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

/** GET /api/pains — fetch all pain points. */
export async function fetchPains(): Promise<PainPoint[]> {
  return request<PainPoint[]>("/api/pains");
}

/** GET /api/pains/:id — fetch a single pain point. */
export async function getPain(id: string): Promise<PainPoint & { error?: string }> {
  return request<PainPoint & { error?: string }>(`/api/pains/${encodeURIComponent(id)}`);
}

/** PATCH /api/pains/:id — update a pain point (status only for F3). */
export async function updatePainStatus(
  id: string,
  status: string
): Promise<{ status?: string; error?: string }> {
  return request<{ status?: string; error?: string }>(
    `/api/pains/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}
