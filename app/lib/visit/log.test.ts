import { describe, expect, it } from "vitest";
import {
  MAX_VISIT_LOG_ENTRIES,
  VISIT_LOG_STORAGE_KEY,
  addVisitEntry,
  clearVisitLog,
  loadVisitLog,
  parseVisitLog,
  removeVisitEntry,
  saveVisitLog,
  type VisitLogEntry,
} from "./log";

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe("visit log helpers", () => {
  it("parses valid entries and discards malformed data", () => {
    expect(parseVisitLog(null)).toEqual([]);
    expect(parseVisitLog("not-json")).toEqual([]);
    expect(parseVisitLog(JSON.stringify({ wrong: true }))).toEqual([]);

    const valid: VisitLogEntry = {
      id: "v1",
      timestamp: "2026-12-13T10:00:00.000Z",
      visitType: "newborn",
      level: "red",
      flagCount: 2,
      message: "ASHA summary",
    };
    const mixed = JSON.stringify([
      valid,
      { id: "bad", visitType: "unknown", level: "red", flagCount: 0, message: "x" },
      { id: "bad2", visitType: "anc", level: "blue", flagCount: 1, message: "y" },
    ]);
    expect(parseVisitLog(mixed)).toEqual([valid]);
  });

  it("prepends new entries and caps at MAX_VISIT_LOG_ENTRIES", () => {
    let entries: VisitLogEntry[] = [];
    for (let i = 0; i < MAX_VISIT_LOG_ENTRIES + 5; i++) {
      entries = addVisitEntry(entries, {
        id: `id-${i}`,
        timestamp: `2026-12-13T10:${String(i).padStart(2, "0")}:00.000Z`,
        visitType: "anc",
        level: "amber",
        flagCount: 1,
        message: `msg ${i}`,
      });
    }
    expect(entries).toHaveLength(MAX_VISIT_LOG_ENTRIES);
    expect(entries[0].id).toBe(`id-${MAX_VISIT_LOG_ENTRIES + 4}`);
  });

  it("removes an entry by id", () => {
    const entries = addVisitEntry([], {
      id: "a",
      timestamp: "2026-12-13T10:00:00.000Z",
      visitType: "child",
      level: "green",
      flagCount: 0,
      message: "ok",
    });
    expect(removeVisitEntry(entries, "a")).toEqual([]);
    expect(removeVisitEntry(entries, "missing")).toHaveLength(1);
  });

  it("saves, loads, and clears via storage", () => {
    const storage = makeMemoryStorage();
    const entries = addVisitEntry([], {
      id: "s1",
      timestamp: "2026-12-13T10:00:00.000Z",
      visitType: "anc",
      level: "red",
      flagCount: 1,
      message: "Refer",
    });

    saveVisitLog(entries, storage);
    expect(storage.getItem(VISIT_LOG_STORAGE_KEY)).toBeTruthy();
    expect(loadVisitLog(storage)).toEqual(entries);

    clearVisitLog(storage);
    expect(loadVisitLog(storage)).toEqual([]);
  });
});
