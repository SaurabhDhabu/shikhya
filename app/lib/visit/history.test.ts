import { describe, expect, it } from "vitest";
import { addRecord, clean, weekCounts, type VisitRecord } from "./history";

const rec = (date: string, level: VisitRecord["level"]): VisitRecord => ({ date, visitType: "anc", level, flags: ["bp"] });

describe("local visit history", () => {
  it("newest first, max 50", () => {
    let l: VisitRecord[] = [];
    for (let i = 0; i < 60; i++) l = addRecord(l, rec("2026-12-13", i % 2 ? "red" : "green"));
    expect(l).toHaveLength(50);
    l = addRecord(l, rec("2026-12-14", "amber"));
    expect(l[0].level).toBe("amber");
  });
  it("drops extra fields and malformed records (no names stored)", () => {
    const out = clean([{ ...rec("2026-12-13", "red"), name: "Sita", phone: "9999999999" }, { date: "x" }, null]);
    expect(out).toEqual([rec("2026-12-13", "red")]);
    expect(clean([{ ...rec("2026-12-13", "red"), flags: ["bp", "free text here!"] }])[0].flags).toEqual(["bp"]);
  });
  it("counts RED/AMBER in the last 7 days", () => {
    const l = [rec("2026-12-13", "red"), rec("2026-12-07", "amber"), rec("2026-12-06", "red"), rec("2026-12-10", "green")];
    expect(weekCounts(l, "2026-12-13")).toEqual({ red: 1, amber: 1 });
  });
});
