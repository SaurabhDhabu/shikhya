/**
 * Vaccines due / overdue / upcoming per the India Universal Immunization Programme (UIP)
 * schedule. Pure, no I/O, no AI. Dates are "YYYY-MM-DD" (UTC). Never a dose amount.
 * "due" from the scheduled age; "overdue" once the stated window ends (4 weeks for the
 * 6/10/14-week doses); "window" when a dose with a hard time limit was missed: ask the ANM.
 */
import { parseDate } from "./pregnancy";
import type { StringKey } from "./strings.en";

type Off = { d?: number; w?: number; m?: number };
export type Vaccine = { id: string; group: StringKey; from: Off; overdue: Off; until?: Off; je?: boolean };

const B: StringKey = "vx.g.birth";
export const VACCINES: Vaccine[] = [
  { id: "hepb0", group: B, from: { d: 0 }, overdue: { d: 1 }, until: { d: 1 } },
  { id: "bcg", group: B, from: { d: 0 }, overdue: { d: 15 }, until: { m: 12 } },
  { id: "opv0", group: B, from: { d: 0 }, overdue: { d: 15 }, until: { d: 15 } },
  ...["opv1", "penta1", "rota1", "fipv1", "pcv1"].map((id) => ({ id, group: "vx.g.6w" as StringKey, from: { w: 6 }, overdue: { w: 10 } })),
  ...["opv2", "penta2", "rota2"].map((id) => ({ id, group: "vx.g.10w" as StringKey, from: { w: 10 }, overdue: { w: 14 } })),
  ...["opv3", "penta3", "rota3", "fipv2", "pcv2"].map((id) => ({ id, group: "vx.g.14w" as StringKey, from: { w: 14 }, overdue: { w: 18 } })),
  ...["mr1", "je1", "pcvb", "vita1"].map((id) => ({ id, group: "vx.g.9m" as StringKey, from: { m: 9 }, overdue: { m: 12 }, je: id === "je1" })),
  ...["mr2", "je2", "dptb1", "opvb", "vita2"].map((id) => ({ id, group: "vx.g.16m" as StringKey, from: { m: 16 }, overdue: { m: 24 }, je: id === "je2" })),
  ...[3, 4, 5, 6, 7, 8, 9].map((k) => ({ id: `vita${k}`, group: "vx.g.vita" as StringKey, from: { m: 24 + (k - 3) * 6 }, overdue: { m: 30 + (k - 3) * 6 } })),
  { id: "dptb2", group: "vx.g.5y", from: { m: 60 }, overdue: { m: 84 } },
  { id: "td10", group: "vx.g.10y", from: { m: 120 }, overdue: { m: 132 } },
  { id: "td16", group: "vx.g.16y", from: { m: 192 }, overdue: { m: 204 } },
];

export function addOff(dob: number, o: Off): number {
  const d = new Date(dob);
  if (o.m) d.setUTCMonth(d.getUTCMonth() + o.m);
  return d.getTime() + ((o.d ?? 0) + (o.w ?? 0) * 7) * 86_400_000;
}

export type VxStatus = "given" | "overdue" | "due" | "upcoming" | "window";
export type VxRow = { id: string; group: StringKey; status: VxStatus; dueFrom: string };

export type VxResult =
  | { ok: true; rows: VxRow[] }
  | { ok: false; error: "pg.err.invalid" | "vx.err.future" | "vx.err.too_old" };

export function immunizationStatus(dob: string, today: string, given: Set<string>, jeDistrict = false): VxResult {
  const b = parseDate(dob);
  const t = parseDate(today);
  if (b === null || t === null) return { ok: false, error: "pg.err.invalid" };
  if (b > t) return { ok: false, error: "vx.err.future" };
  if (addOff(b, { m: 18 * 12 }) < t) return { ok: false, error: "vx.err.too_old" };
  const rows: VxRow[] = [];
  for (const v of VACCINES) {
    if (v.je && !jeDistrict) continue;
    const from = addOff(b, v.from);
    let status: VxStatus;
    if (given.has(v.id)) status = "given";
    else if (t < from) status = "upcoming";
    else if (v.until && t > addOff(b, v.until)) status = "window";
    else if (t >= addOff(b, v.overdue)) status = "overdue";
    else status = "due";
    rows.push({ id: v.id, group: v.group, status, dueFrom: new Date(from).toISOString().slice(0, 10) });
  }
  return { ok: true, rows };
}
