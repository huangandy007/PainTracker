const STORAGE_KEY = "kanban_manual_sort";

type ManualSortData = Record<string, string[]>;

function readAll(): ManualSortData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || Array.isArray(parsed) || parsed === null) return {};
    return parsed as ManualSortData;
  } catch { return {}; }
}

function writeAll(data: ManualSortData): void {
  try {
    if (Object.keys(data).length === 0) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { /* localStorage full */ }
}

export function getSortOrder(columnId: string): string[] | null {
  return readAll()[columnId] ?? null;
}

export function setSortOrder(columnId: string, cardIds: string[]): void {
  const data = readAll();
  if (cardIds.length === 0) delete data[columnId];
  else data[columnId] = cardIds;
  writeAll(data);
}

export function clearSortOrder(columnId: string): void {
  const data = readAll();
  delete data[columnId];
  writeAll(data);
}
