import type { PainPoint } from "@/lib/pain/types";
import type {
  TagsResponse, CreateTagRequest, CreateTagResponse,
  RenameTagRequest, RenameTagResponse,
  MergeTagRequest, MergeTagResponse,
  DeleteTagResponse,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:57080";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "请求失败");
  }
  return res.json();
}

export async function fetchTags(): Promise<TagsResponse> {
  return request<TagsResponse>("/api/tags");
}

export async function createTag(req: CreateTagRequest): Promise<CreateTagResponse> {
  return request<CreateTagResponse>("/api/tags", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function renameTag(name: string, req: RenameTagRequest): Promise<RenameTagResponse> {
  return request<RenameTagResponse>(`/api/tags/${encodeURIComponent(name)}/rename`, {
    method: "PUT",
    body: JSON.stringify(req),
  });
}

export async function mergeTag(name: string, req: MergeTagRequest): Promise<MergeTagResponse> {
  return request<MergeTagResponse>(`/api/tags/${encodeURIComponent(name)}/merge`, {
    method: "PUT",
    body: JSON.stringify(req),
  });
}

export async function fetchPainsByTags(tags: string[]): Promise<PainPoint[]> {
  const encoded = tags.map(encodeURIComponent).join(",");
  return request<PainPoint[]>(`/api/pains?tags=${encoded}`);
}

export async function deleteTag(name: string): Promise<DeleteTagResponse> {
  return request<DeleteTagResponse>(`/api/tags/${encodeURIComponent(name)}`, {
    method: "DELETE",
  });
}
