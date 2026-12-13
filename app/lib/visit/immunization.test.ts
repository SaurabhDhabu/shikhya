import { describe, expect, it } from "vitest";
import { immunizationStatus } from "./immunization";

const st = (dob: string, today: string, given: string[] = [], je = false) => {
  const r = immunizationStatus(dob, today, new Set(given), je);
  if (!r.ok) throw new Error(r.error);
  return Object.fromEntries(r.rows.map((x) => [x.id, x.status]));
};
const DOB = "2026-01-01";

describe("UIP due checker", () => {
  it("birth: Hep B within 24 h, then window passed", () => {
    expect(st(DOB, "2026-01-01").hepb0).toBe("due");
    expect(st(DOB, "2026-01-02").hepb0).toBe("overdue");
    expect(st(DOB, "2026-01-03").hepb0).toBe("window");
    expect(st(DOB, "2026-01-03").bcg).toBe("due");
  });
  it("6 weeks: upcoming at 41 d, due at 42 d, overdue at 70 d", () => {
    expect(st(DOB, "2026-02-11").penta1).toBe("upcoming"); // 41 d
    expect(st(DOB, "2026-02-12").penta1).toBe("due"); // 42 d
    expect(st(DOB, "2026-03-11").penta1).toBe("due"); // 69 d
    expect(st(DOB, "2026-03-12").penta1).toBe("overdue"); // 70 d
  });
  it("10 and 14 weeks boundaries", () => {
    expect(st(DOB, "2026-03-11").penta2).toBe("upcoming");
    expect(st(DOB, "2026-03-12").penta2).toBe("due");
    expect(st(DOB, "2026-04-09").penta2).toBe("overdue"); // 98 d
    expect(st(DOB, "2026-04-08").penta3).toBe("upcoming"); // 97 d
    expect(st(DOB, "2026-04-09").penta3).toBe("due"); // 98 d
  });
  it("9 months and 16 months boundaries (calendar months)", () => {
    expect(st(DOB, "2026-09-30").mr1).toBe("upcoming");
    expect(st(DOB, "2026-10-01").mr1).toBe("due");
    expect(st(DOB, "2026-12-31").mr1).toBe("due");
    expect(st(DOB, "2027-01-01").mr1).toBe("overdue");
    expect(st(DOB, "2027-04-30").mr2).toBe("upcoming");
    expect(st(DOB, "2027-05-01").mr2).toBe("due");
    expect(st(DOB, "2028-01-01").mr2).toBe("overdue");
  });
  it("ticked vaccines are given; JE only in JE districts", () => {
    expect(st(DOB, "2026-03-12", ["penta1"]).penta1).toBe("given");
    expect(st(DOB, "2026-10-01").je1).toBeUndefined();
    expect(st(DOB, "2026-10-01", [], true).je1).toBe("due");
  });
  it("rejects future and invalid dates", () => {
    expect(immunizationStatus("2026-12-14", "2026-12-13", new Set())).toEqual({ ok: false, error: "vx.err.future" });
    expect(immunizationStatus("x", "2026-12-13", new Set()).ok).toBe(false);
  });
});
