/**
 * De-identified visit history kept only in this phone's localStorage.
 * Stores {date, visitType, level, flag ids}; no names, phone numbers or free text.
 */
import type { Level, VisitType } from "./rules";

export type VisitRecord = { date: string; visitType: VisitType; level: Level; flags: string[] };
export const HISTORY_KEY = "shikhya.visit.history.v1";
export const HISTORY_MAX = 50;
const TYPES = new Set(["anc", "pnc", "newborn", "child"]);
const LEVELS = new Set(["red", "amber", "green"]);

/** Keep only well-formed records with exactly the allowed fields. */
export function clean(raw: unknown): VisitRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: VisitRecord[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const { date, visitType, level, flags } = r as Record<string, unknown>;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (!TYPES.has(visitType as string) || !LEVELS.has(level as string) || !Array.isArray(flags)) continue;
    out.push({
      date,
      visitType: visitType as VisitType,
      level: level as Level,
      flags: flags.filter((f): f is string => typeof f === "string" && /^[a-z0-9_]{1,40}$/.test(f)),
    });
  }
  return out.slice(0, HISTORY_MAX);
}

export function addRecord(list: VisitRecord[], rec: VisitRecord): VisitRecord[] {
  return clean([rec, ...list]);
}

/** RED / AMBER counts over the last 7 days including today. */
export function weekCounts(list: VisitRecord[], today: string): { red: number; amber: number } {
  const t = Date.parse(`${today}T00:00:00Z`);
  let red = 0;
  let amber = 0;
  for (const r of list) {
    const age = (t - Date.parse(`${r.date}T00:00:00Z`)) / 86_400_000;
    if (age < 0 || age > 6) continue;
    if (r.level === "red") red++;
    else if (r.level === "amber") amber++;
  }
  return { red, amber };
}

export function loadHistory(): VisitRecord[] {
  try {
    return clean(JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"));
  } catch {
    return [];
  }
}
export function saveHistory(list: VisitRecord[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(clean(list)));
  } catch {
    /* storage full or blocked: ignore */
  }
}
