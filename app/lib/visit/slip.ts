/**
 * Referral slip: a 1080x1350 PNG card the ASHA can share or show at the facility.
 * Content comes only from the fixed rules (evaluate()); no names are stored.
 * The name line is printed empty, for handwriting.
 */
import { tr, type Flag, type Level, type VisitType } from "./rules";
import { EN, type StringKey } from "./strings.en";

export const SLIP_W = 1080;
export const SLIP_H = 1350;
export const MAX_SIGNS = 5;

export type Bilingual = { or: string; en: string };
export type SlipContent = {
  brand: string;
  title: Bilingual;
  level: "red" | "amber";
  levelLabel: Bilingual;
  visit: Bilingual;
  visitLabel: Bilingual;
  signsLabel: Bilingual;
  signs: Bilingual[];
  moreSigns: number;
  moreLabel: Bilingual;
  actionLabel: Bilingual;
  action: Bilingual;
  timeLabel: Bilingual;
  time: string;
  nameLabel: Bilingual;
  footer: Bilingual;
};

const bi = (k: StringKey): Bilingual => ({ or: tr(k), en: EN[k] });

export function fmtDateTime(d: Date): string {
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
}

/** Slip text for a RED or AMBER result; null for GREEN (no slip). */
export function slipContent(type: VisitType, level: Level, flags: Flag[], now: Date): SlipContent | null {
  if (level === "green") return null;
  const shown = flags.slice(0, MAX_SIGNS);
  // Extra actions (ORS, TB, LBW…) carried by the flags, added after the main action once each.
  const base = level === "red" ? "action.red" : "action.amber";
  const extrasOr = new Set<string>();
  const extrasEn = new Set<string>();
  for (const f of flags) {
    const or = f.action_or.replace(tr(f.level === "red" ? "action.red" : "action.amber"), "").trim();
    const en = f.action_en.replace(EN[f.level === "red" ? "action.red" : "action.amber"], "").trim();
    if (or) extrasOr.add(or);
    if (en) extrasEn.add(en);
  }
  return {
    brand: "ଶିକ୍ଷା Shikhya",
    title: bi("slip.button"),
    level,
    levelLabel: bi(level === "red" ? "ui.level.red" : "ui.level.amber"),
    visit: bi(`type.${type}` as StringKey),
    visitLabel: bi("ui.msg.visit"),
    signsLabel: bi("ui.flags"),
    signs: shown.map((f) => ({ or: f.or, en: f.en })),
    moreSigns: Math.max(0, flags.length - shown.length),
    moreLabel: bi("slip.more"),
    actionLabel: bi("ui.action"),
    action: { or: [tr(base), ...extrasOr].join(" "), en: [EN[base], ...extrasEn].join(" ") },
    timeLabel: bi("slip.time"),
    time: fmtDateTime(now),
    nameLabel: bi("slip.name"),
    footer: bi("slip.footer"),
  };
}

/** Greedy word wrap with a caller-supplied width measure (canvas measureText in the browser). */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && measure(next) > maxWidth) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function slipFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `referral-slip-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.png`;
}

const COLORS = {
  red: "#b42318",
  amber: "#94570f",
  ink: "#292524",
  muted: "#6b625c",
  paper: "#f7f5f0",
  brand: "#0f6b5f",
  line: "#d6d3ce",
};

/** Draw the slip on a 1080x1350 canvas context. `family` is the page's Odia font-family list. */
export function drawSlip(ctx: CanvasRenderingContext2D, c: SlipContent, family: string): void {
  const M = 64;
  const W = SLIP_W - M * 2;
  const tone = COLORS[c.level];
  const font = (size: number, weight = 400) => `${weight} ${size}px ${family}`;
  const text = (s: string, x: number, y: number, size: number, color: string, weight = 400) => {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  };
  /** Wrapped paragraph; returns the y after it. Stops at `limit`. */
  const para = (s: string, x: number, y: number, width: number, size: number, color: string, weight = 400, limit = SLIP_H) => {
    ctx.font = font(size, weight);
    const lh = Math.round(size * 1.45);
    for (const line of wrapText(s, width, (t) => ctx.measureText(t).width)) {
      if (y + lh > limit) break;
      text(line, x, y + size, size, color, weight);
      y += lh;
    }
    return y;
  };

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, SLIP_W, SLIP_H);
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, SLIP_W, 16);

  // Header
  let y = 56;
  text(c.brand, M, y + 44, 44, COLORS.brand, 700);
  ctx.textAlign = "right";
  text(c.title.or, SLIP_W - M, y + 30, 30, COLORS.ink, 600);
  text(c.title.en, SLIP_W - M, y + 64, 24, COLORS.muted);
  ctx.textAlign = "left";
  y += 100;

  // Level band
  const bandTop = y;
  ctx.font = font(40, 700);
  const levelLines = wrapText(c.levelLabel.or, W - 48, (t) => ctx.measureText(t).width).length;
  const bandH = 52 + levelLines * 58 + 48;
  ctx.fillStyle = tone;
  roundRect(ctx, M, bandTop, W, bandH, 24);
  ctx.fill();
  text(c.level === "red" ? "RED" : "AMBER", M + 24, bandTop + 42, 26, "#ffffff", 700);
  y = para(c.levelLabel.or, M + 24, bandTop + 52, W - 48, 40, "#ffffff", 700);
  text(c.levelLabel.en, M + 24, y + 28, 26, "#ffffff", 500);
  y = bandTop + bandH + 28;

  // Visit and time
  const row = (label: { or: string; en: string }, value: string, valueEn?: string) => {
    text(`${label.or} · ${label.en}`, M, y + 24, 24, COLORS.muted, 500);
    y = para(value, M, y + 34, W, 32, COLORS.ink, 600);
    if (valueEn) y = para(valueEn, M, y - 6, W, 24, COLORS.muted);
    y += 12;
  };
  row(c.visitLabel, c.visit.or, c.visit.en);
  row(c.timeLabel, c.time);

  // Signs
  rule(ctx, M, y, W);
  y += 20;
  text(`${c.signsLabel.or} · ${c.signsLabel.en}`, M, y + 24, 24, COLORS.muted, 500);
  y += 40;
  const signLimit = SLIP_H - 420;
  c.signs.forEach((s, i) => {
    if (y > signLimit) return;
    text(`${i + 1}.`, M, y + 32, 32, tone, 700);
    y = para(s.or, M + 48, y, W - 48, 32, COLORS.ink, 600, signLimit + 60);
    y = para(s.en, M + 48, y - 4, W - 48, 24, COLORS.muted, 400, signLimit + 60);
    y += 10;
  });
  if (c.moreSigns > 0) {
    text(`+${c.moreSigns} ${c.moreLabel.or} · ${c.moreLabel.en}`, M + 48, y + 24, 24, COLORS.muted, 500);
    y += 40;
  }

  // Action box
  y += 8;
  const actTop = y;
  ctx.font = font(30, 600);
  const orLines = wrapText(c.action.or, W - 48, (t) => ctx.measureText(t).width).length;
  ctx.font = font(24);
  const enLines = wrapText(c.action.en, W - 48, (t) => ctx.measureText(t).width).length;
  const actH = Math.min(SLIP_H - 230 - actTop, 70 + orLines * 44 + enLines * 35 + 16);
  ctx.fillStyle = COLORS.paper;
  roundRect(ctx, M, actTop, W, actH, 20);
  ctx.fill();
  ctx.fillStyle = tone;
  ctx.fillRect(M, actTop, 10, actH);
  text(`${c.actionLabel.or} · ${c.actionLabel.en}`, M + 30, actTop + 40, 24, COLORS.muted, 600);
  y = para(c.action.or, M + 30, actTop + 54, W - 60, 30, COLORS.ink, 600, actTop + actH);
  para(c.action.en, M + 30, y, W - 60, 24, COLORS.ink, 400, actTop + actH);

  // Name line (printed empty, for handwriting), then footer
  const nameY = SLIP_H - 170;
  text(`${c.nameLabel.or} · ${c.nameLabel.en}:`, M, nameY, 30, COLORS.ink, 600);
  ctx.font = font(30, 600);
  const nx = M + ctx.measureText(`${c.nameLabel.or} · ${c.nameLabel.en}:`).width + 16;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nx, nameY + 6);
  ctx.lineTo(SLIP_W - M, nameY + 6);
  ctx.stroke();

  rule(ctx, M, SLIP_H - 110, W);
  text(c.footer.or, M, SLIP_H - 68, 24, COLORS.muted);
  text(c.footer.en, M, SLIP_H - 32, 22, COLORS.muted);
}

function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(x, y, w, 2);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
