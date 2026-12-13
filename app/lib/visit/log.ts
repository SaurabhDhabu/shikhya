import type { Level, VisitType } from "./rules";

export const VISIT_LOG_STORAGE_KEY = "shikhya.asha.visits.v1";
export const MAX_VISIT_LOG_ENTRIES = 20;

export type VisitLogEntry = {
  id: string;
  timestamp: string;
  visitType: VisitType;
  level: Level;
  flagCount: number;
  message: string;
};

const VALID_TYPES = new Set<VisitType>(["anc", "newborn", "child"]);
const VALID_LEVELS = new Set<Level>(["red", "amber", "green"]);

function isValidEntry(x: unknown): x is VisitLogEntry {
  if (!x || typeof x !== "object") return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    e.id.length > 0 &&
    typeof e.timestamp === "string" &&
    typeof e.visitType === "string" &&
    VALID_TYPES.has(e.visitType as VisitType) &&
    typeof e.level === "string" &&
    VALID_LEVELS.has(e.level as Level) &&
    typeof e.flagCount === "number" &&
    Number.isFinite(e.flagCount) &&
    e.flagCount >= 0 &&
    typeof e.message === "string"
  );
}

/** Parse serialized visit log JSON safely, discarding malformed entries. */
export function parseVisitLog(raw: string | null): VisitLogEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEntry).slice(0, MAX_VISIT_LOG_ENTRIES);
  } catch {
    return [];
  }
}

/** Prepend a new anonymized visit summary and cap the list at MAX_VISIT_LOG_ENTRIES. */
export function addVisitEntry(
  entries: VisitLogEntry[],
  input: Omit<VisitLogEntry, "id" | "timestamp"> & { id?: string; timestamp?: string },
): VisitLogEntry[] {
  const entry: VisitLogEntry = {
    id: input.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: input.timestamp ?? new Date().toISOString(),
    visitType: input.visitType,
    level: input.level,
    flagCount: input.flagCount,
    message: input.message,
  };
  return [entry, ...entries.filter((e) => e.id !== entry.id)].slice(0, MAX_VISIT_LOG_ENTRIES);
}

/** Remove one entry by id. */
export function removeVisitEntry(entries: VisitLogEntry[], id: string): VisitLogEntry[] {
  return entries.filter((e) => e.id !== id);
}

export function loadVisitLog(storage?: Pick<Storage, "getItem">): VisitLogEntry[] {
  try {
    const store = storage ?? window.localStorage;
    return parseVisitLog(store.getItem(VISIT_LOG_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveVisitLog(entries: VisitLogEntry[], storage?: Pick<Storage, "setItem">): void {
  try {
    const store = storage ?? window.localStorage;
    store.setItem(VISIT_LOG_STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_VISIT_LOG_ENTRIES)));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function clearVisitLog(storage?: Pick<Storage, "removeItem">): void {
  try {
    const store = storage ?? window.localStorage;
    store.removeItem(VISIT_LOG_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
