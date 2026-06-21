const DRAFT_PREFIX = "draft:";

/**
 * Save a draft to localStorage. Used by F2 (quick-capture) and F5 (card detail)
 * when the auto-lock imminent event fires.
 *
 * @param moduleKey - unique key for the module (e.g. "quick-capture", "card-detail")
 * @param data - serializable data to persist
 */
export function saveDraft(moduleKey: string, data: unknown): void {
  try {
    localStorage.setItem(`${DRAFT_PREFIX}${moduleKey}`, JSON.stringify(data));
  } catch {
    // localStorage full or unavailable — silently fail (drafts are convenience, not data integrity).
  }
}

/**
 * Load a previously saved draft.
 * @returns the parsed data, or null if no draft exists.
 */
export function loadDraft<T = unknown>(moduleKey: string): T | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${moduleKey}`);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Clear a draft after it has been successfully submitted/saved.
 */
export function clearDraft(moduleKey: string): void {
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${moduleKey}`);
  } catch {
    // silently fail
  }
}
