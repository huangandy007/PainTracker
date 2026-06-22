import type { PainPoint } from "@/lib/pain/types";
import type {
  TagsResponse, CreateTagRequest, CreateTagResponse,
  RenameTagRequest, RenameTagResponse,
  MergeTagRequest, MergeTagResponse,
  DeleteTagResponse,
} from "./types";

const BASE = "/api";

async function authHeaders(): Promise<HeadersInit> {
  // Session cookie is sent automatically via credentials: "same-origin"
  return { "Content-Type": "application/json" };
}

export async function fetchTags(): Promise<TagsResponse> {
  const res = await fetch(`${BASE}/tags`, { credentials: "same-origin" });
  if (!res.ok) throw new Error("加载标签列表失败");
  return res.json();
}

export async function createTag(req: CreateTagRequest): Promise<CreateTagResponse> {
  const res = await fetch(`${BASE}/tags`, {
    method: "POST",
    credentials: "same-origin",
    headers: await authHeaders(),
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "创建标签失败");
  }
  return res.json();
}

export async function renameTag(name: string, req: RenameTagRequest): Promise<RenameTagResponse> {
  const encoded = encodeURIComponent(name);
  const res = await fetch(`${BASE}/tags/${encoded}/rename`, {
    method: "PUT",
    credentials: "same-origin",
    headers: await authHeaders(),
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "重命名标签失败");
  }
  return res.json();
}

export async function mergeTag(name: string, req: MergeTagRequest): Promise<MergeTagResponse> {
  const encoded = encodeURIComponent(name);
  const res = await fetch(`${BASE}/tags/${encoded}/merge`, {
    method: "PUT",
    credentials: "same-origin",
    headers: await authHeaders(),
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "合并标签失败");
  }
  return res.json();
}

export async function fetchPainsByTags(tags: string[]): Promise<PainPoint[]> {
  const encoded = tags.map(encodeURIComponent).join(",");
  const res = await fetch(`${BASE}/pains?tags=${encoded}`, { credentials: "same-origin" });
  if (!res.ok) throw new Error("按标签筛选失败");
  return res.json();
}

export async function deleteTag(name: string): Promise<DeleteTagResponse> {
  const encoded = encodeURIComponent(name);
  const res = await fetch(`${BASE}/tags/${encoded}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "删除标签失败");
  }
  return res.json();
}
