import type { SetupRequest, UnlockRequest, StatusResponse, UnlockResponse } from "./types";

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
    // Let callers handle API-level errors via returned fields.
    return data as T;
  }

  return data as T;
}

/** GET /api/auth/status — fetch current auth state. */
export async function getStatus(): Promise<StatusResponse> {
  return request<StatusResponse>("/api/auth/status");
}

/** POST /api/auth/setup — set initial password. */
export async function setupPassword(
  password: string,
  lockTimeout: number
): Promise<{ success?: boolean; error?: string }> {
  return request<{ success?: boolean; error?: string }>("/api/auth/setup", {
    method: "POST",
    body: JSON.stringify({ password, lockTimeout } satisfies SetupRequest),
  });
}

/** POST /api/auth/unlock — verify password. */
export async function unlock(password: string): Promise<UnlockResponse> {
  return request<UnlockResponse>("/api/auth/unlock", {
    method: "POST",
    body: JSON.stringify({ password } satisfies UnlockRequest),
  });
}

/** POST /api/auth/lock — manually lock the application. */
export async function lock(): Promise<{ success: boolean }> {
  return request<{ success: boolean }>("/api/auth/lock", {
    method: "POST",
  });
}

/** POST /api/auth/change-password — change login password. */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success?: boolean; error?: string }> {
  return request<{ success?: boolean; error?: string }>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
