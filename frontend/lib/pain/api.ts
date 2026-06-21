import type { CreatePainRequest, CreatePainResponse, TodayCountResponse, PainPoint, SearchResult, PatchPainRequest } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:57080";
const FETCH_TIMEOUT_MS = 10_000;

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      ...options,
    });

    const data = await res.json();

    if (!res.ok) {
      const err = data as { error?: string };
      throw new Error(err.error ?? `请求失败 (${res.status})`);
    }

    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}

/** POST /api/pains — create a new pain point. */
export async function createPain(
  req: CreatePainRequest
): Promise<CreatePainResponse> {
  return request<CreatePainResponse>("/api/pains", {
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
export async function getPain(id: string): Promise<PainPoint> {
  return request<PainPoint>(`/api/pains/${encodeURIComponent(id)}`);
}

/** PATCH /api/pains/:id — update a pain point (status only for F3). */
export async function updatePainStatus(
  id: string,
  status: string
): Promise<{ status?: string }> {
  return request<{ status?: string }>(
    `/api/pains/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

/** GET /api/pains/search?q= — full-text search via FTS5. */
export async function searchPains(q: string): Promise<SearchResult[]> {
  const encoded = encodeURIComponent(q.trim());
  if (!encoded) return [];
  return request<SearchResult[]>(`/api/pains/search?q=${encoded}`);
}

/** PATCH /api/pains/:id — partial update (F5 edit / F3 status change). */
export async function patchPain(
  id: string,
  fields: PatchPainRequest
): Promise<PainPoint> {
  return request<PainPoint>(`/api/pains/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(fields),
  });
}

// ── 007-daily-notes API ──

import type { DatesResponse, ReviewDueResponse, ReviewResponse } from "./types";

/** GET /api/pains/dates — heatmap date list with counts. */
export async function fetchDates(): Promise<DatesResponse> {
  return request<DatesResponse>("/api/pains/dates");
}

/** GET /api/pains?before=&after= — fetch pains in date range. */
export async function fetchPainsByDateRange(
  before: string,
  after: string
): Promise<PainPoint[]> {
  const params = new URLSearchParams({ before, after });
  return request<PainPoint[]>(`/api/pains?${params.toString()}`);
}

/** GET /api/pains/review-due — fetch cards due for review today. */
export async function fetchReviewDue(): Promise<ReviewDueResponse> {
  return request<ReviewDueResponse>("/api/pains/review-due");
}

/** POST /api/pains/:id/review — submit review score. */
export async function submitReview(
  id: string,
  score: number
): Promise<ReviewResponse> {
  return request<ReviewResponse>(
    `/api/pains/${encodeURIComponent(id)}/review`,
    {
      method: "POST",
      body: JSON.stringify({ score }),
    }
  );
}
