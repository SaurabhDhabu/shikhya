/**
 * EDD / gestational-age arithmetic from the LMP. Pure, no I/O, no AI.
 * Dates are "YYYY-MM-DD" strings handled in UTC so time zones never shift a day.
 * EDD = LMP + 280 days (Naegele). ANC contacts: 1st by 12 weeks, 2nd 14–26,
 * 3rd 28–34, 4th 36 weeks to term (NHM / MoHFW 4-ANC schedule).
 */
import type { StringKey } from "./strings.en";

const DAY = 86_400_000;

export function parseDate(s: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : null;
}

export function fmtISO(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

export type PregnancyInfo =
  | {
      ok: true;
      edd: string;
      gaDays: number;
      weeks: number;
      days: number;
      trimester: 1 | 2 | 3;
      next: StringKey;
      pastEdd: boolean;
    }
  | { ok: false; error: "pg.err.invalid" | "pg.err.future" | "pg.err.too_old" };

export function pregnancyInfo(lmp: string, today: string): PregnancyInfo {
  const l = parseDate(lmp);
  const t = parseDate(today);
  if (l === null || t === null) return { ok: false, error: "pg.err.invalid" };
  const gaDays = Math.round((t - l) / DAY);
  if (gaDays < 0) return { ok: false, error: "pg.err.future" };
  if (gaDays > 44 * 7) return { ok: false, error: "pg.err.too_old" };
  const weeks = Math.floor(gaDays / 7);
  const days = gaDays % 7;
  const trimester = weeks < 14 ? 1 : weeks < 28 ? 2 : 3;
  const pastEdd = gaDays > 280;
  const next: StringKey = pastEdd
    ? "pg.anc.past_edd"
    : weeks <= 12
      ? "pg.anc.1"
      : weeks <= 26
        ? "pg.anc.2"
        : weeks <= 34
          ? "pg.anc.3"
          : "pg.anc.4";
  return { ok: true, edd: fmtISO(l + 280 * DAY), gaDays, weeks, days, trimester, next, pastEdd };
}
