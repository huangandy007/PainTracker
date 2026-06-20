// ── Domain type (aligns with backend/internal/pain/model.go) ──

export interface PainPoint {
  id: string;           // pt-YYYY-MMDD-NNN
  title: string;
  description: string;
  status: string;
  severity: string;
  urgency: string;
  department: string;
  impactScope: number;
  iceScore: number;
  tags: string[];
  linkedPains: string[];
  createdAt: string;   // ISO 8601
  updatedAt: string;   // ISO 8601
}

// ── Request/Response types ──

export interface CreatePainRequest {
  id: string;
  title: string;
  description: string;
  status: string;
  severity: string;
  urgency: string;
  department: string;
  impactScope: number;
  iceScore: number;
  tags: string;        // JSON-encoded array
  linkedPains: string;  // JSON-encoded array
  createdAt: string;
  updatedAt: string;
}

export interface CreatePainResponse {
  id: string;
}

export interface TodayCountResponse {
  count: number;
}

// ── F4: Search ──

export interface SearchResult {
  id: string;
  title: string;
  description: string;
  status: string;
  severity: string;
  urgency: string;
  department: string;
  impactScope: number;
  iceScore: number;
  tags: string[];
  linkedPains: string[];
  createdAt: string;
  updatedAt: string;
  snippet: string;  // FTS5 snippet with «» delimiters
  rank: number;
}

// ── F5: Patch (partial update) ──

export interface PatchPainRequest {
  title?: string;
  description?: string;
  department?: string;
  severity?: string;
  urgency?: string;
  impact_scope?: number;
  impact?: number;     // ICE - I
  confidence?: number;  // ICE - C
  ease?: number;        // ICE - E
  tags?: string[];
  status?: string;
}

export type SaveState = "saved" | "dirty" | "saving" | "error";

// ── Draft types ──

export interface QuickCaptureDraft {
  title: string;
  description: string;
  savedAt: string;     // ISO 8601
}
