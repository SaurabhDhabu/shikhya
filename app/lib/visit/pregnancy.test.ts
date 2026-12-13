import { describe, expect, it } from "vitest";
import { pregnancyInfo } from "./pregnancy";

const ok = (lmp: string, today: string) => {
  const r = pregnancyInfo(lmp, today);
  if (!r.ok) throw new Error(r.error);
  return r;
};

describe("EDD and gestational age", () => {
  it("EDD = LMP + 280 days, leap and non-leap years", () => {
    expect(ok("2023-02-01", "2023-02-01").edd).toBe("2023-11-08");
    expect(ok("2024-02-01", "2024-02-01").edd).toBe("2024-11-07"); // 29 Feb 2024 inside
    expect(ok("2023-06-15", "2023-06-15").edd).toBe("2024-03-21"); // crosses 29 Feb 2024
    expect(ok("2025-12-20", "2025-12-20").edd).toBe("2026-09-26");
  });
  it("weeks + days", () => {
    const r = ok("2026-01-01", "2026-03-05"); // 63 days
    expect([r.gaDays, r.weeks, r.days]).toEqual([63, 9, 0]);
    expect(ok("2024-02-20", "2024-03-01").gaDays).toBe(10); // leap day counted
  });
  it("trimester boundaries 13w6d / 14w / 27w6d / 28w", () => {
    expect(ok("2026-01-01", "2026-04-08").trimester).toBe(1); // 97 d = 13w6d
    expect(ok("2026-01-01", "2026-04-09").trimester).toBe(2); // 98 d = 14w
    expect(ok("2026-01-01", "2026-07-15").trimester).toBe(2); // 195 d = 27w6d
    expect(ok("2026-01-01", "2026-07-16").trimester).toBe(3); // 196 d = 28w
  });
  it("next ANC contact", () => {
    expect(ok("2026-01-01", "2026-03-26").next).toBe("pg.anc.1"); // 12w0d
    expect(ok("2026-01-01", "2026-04-02").next).toBe("pg.anc.2"); // 13w
    expect(ok("2026-01-01", "2026-07-09").next).toBe("pg.anc.3"); // 27w
    expect(ok("2026-01-01", "2026-09-03").next).toBe("pg.anc.4"); // 35w
    expect(ok("2026-01-01", "2026-10-08").next).toBe("pg.anc.4"); // 280 d = EDD
    expect(ok("2026-01-01", "2026-10-09").next).toBe("pg.anc.past_edd");
  });
  it("rejects future, > 44 weeks and invalid dates", () => {
    expect(pregnancyInfo("2026-12-14", "2026-12-13")).toEqual({ ok: false, error: "pg.err.future" });
    expect(pregnancyInfo("2026-01-01", "2026-11-05").ok).toBe(true); // 308 d = 44w
    expect(pregnancyInfo("2026-01-01", "2026-11-06")).toEqual({ ok: false, error: "pg.err.too_old" });
    expect(pregnancyInfo("2026-02-30", "2026-03-05")).toEqual({ ok: false, error: "pg.err.invalid" });
    expect(pregnancyInfo("", "2026-03-05")).toEqual({ ok: false, error: "pg.err.invalid" });
  });
});
