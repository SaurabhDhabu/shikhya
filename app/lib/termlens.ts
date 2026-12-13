import "server-only";
import { readFileSync } from "fs";
import path from "path";
// Static import: bundled at build time so it always ships with the Vercel function.
import rawLexicon from "@/data/term_lexicon.json";

/**
 * Term Lens: finds Odia science terms in a piece of text and maps them to English,
 * using the 787-term science lexicon generated with Adaption Invent, or the
 * health lexicon (data/health_lexicon.json) when it exists.
 *
 * The detection rule mirrors pipeline/eval_mcq.py `hints_for` exactly, so what the
 * app sends to the model is what the eval measured:
 *   - only terms of length >= 3, longest first (stable on file order for ties)
 *   - a term matches only where it is NOT preceded by an Odia character
 *     (lookbehind (?<![଀-୿])); Odia suffixes may follow
 *   - after a match, every occurrence of that term is blanked out so shorter
 *     overlapping terms don't double-match
 *   - at most 8 hints
 */
export type LexEntry = { en: string; def: string; confuse: string };
export type TermHit = LexEntry & { term: string; start: number; end: number };
export type TermInfo = LexEntry & { term: string };

const MAX_HINTS = 8;

export type Domain = "health" | "science";

type Lexicon = { lex: Record<string, LexEntry>; order: string[] };

function build(raw: unknown): Lexicon {
  const lex: Record<string, LexEntry> = {};
  for (const [k, v] of Object.entries((raw ?? {}) as Record<string, Partial<LexEntry>>)) {
    if (!v || typeof v.en !== "string" || !v.en.trim()) continue;
    lex[k] = { en: v.en.trim(), def: typeof v.def === "string" ? v.def : "", confuse: typeof v.confuse === "string" ? v.confuse : "" };
  }
  // Array.prototype.sort is stable, matching Python's sorted(..., reverse=True) on ties.
  const order = Object.keys(lex)
    .filter((t) => t.length >= 3)
    .sort((a, b) => b.length - a.length);
  return { lex, order };
}

const SCIENCE = build(rawLexicon);

/** Health lexicon: data/health_lexicon.json when present (same shape), else the science lexicon. */
function loadHealth(): { lexicon: Lexicon; own: boolean } {
  try {
    const raw = JSON.parse(readFileSync(path.join(process.cwd(), "data", "health_lexicon.json"), "utf8"));
    const lexicon = build(raw);
    if (lexicon.order.length > 0) return { lexicon, own: true };
  } catch {
    // missing or malformed: fall back
  }
  return { lexicon: SCIENCE, own: false };
}
const HEALTH = loadHealth();

const pick = (d: Domain) => (d === "science" ? SCIENCE : HEALTH.lexicon);

export const LEXICON_SIZE = Object.keys(SCIENCE.lex).length;
export const HEALTH_LEXICON_SIZE = HEALTH.own ? Object.keys(HEALTH.lexicon.lex).length : 0;

function isOdia(ch: string | undefined): boolean {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return c >= 0x0b00 && c <= 0x0b7f;
}

/** First index of `term` in `s` (from `from`) that is not preceded by an Odia character, or -1. */
function searchBoundary(s: string, term: string, from = 0, ok?: (i: number) => boolean): number {
  let i = s.indexOf(term, from);
  while (i !== -1) {
    if (!isOdia(s[i - 1]) && (!ok || ok(i))) return i;
    i = s.indexOf(term, i + 1);
  }
  return -1;
}

export function findTerms(text: string, domain: Domain = "health"): TermHit[] {
  if (!text) return [];
  const { lex: LEX, order: ORDER } = pick(domain);
  // 1. Detection: identical to the eval (string blanking on a working copy).
  const found: string[] = [];
  let low = text;
  for (const t of ORDER) {
    if (searchBoundary(low, t) !== -1) {
      found.push(t);
      low = low.split(t).join(" ");
    }
  }
  // 2. Positions in the original text, for underlining. Longest-first, no overlaps.
  const claimed: [number, number][] = [];
  const free = (s: number, e: number) => claimed.every(([a, b]) => e <= a || s >= b);
  const hits: TermHit[] = [];
  for (const t of found.slice(0, MAX_HINTS)) {
    const start = searchBoundary(text, t, 0, (i) => free(i, i + t.length));
    const end = start === -1 ? -1 : start + t.length;
    if (start !== -1) claimed.push([start, end]);
    hits.push({ term: t, ...LEX[t], start, end });
  }
  return hits;
}

/** The system message the eval adds in --hints mode (same wording), or null when nothing matched. */
export function termHintMessage(hits: { term: string; en: string }[], domain: Domain = "health"): string | null {
  if (hits.length === 0) return null;
  return (domain === "science" ? "Odia science term hints (Odia = English): " : "Odia health term hints (Odia = English): ") + hits.map((h) => `${h.term} = ${h.en}`).join("; ");
}

/** Public shape returned to the client (no offsets). */
export function toTermInfo(hits: TermHit[]): TermInfo[] {
  return hits.map(({ term, en, def, confuse }) => ({ term, en, def, confuse }));
}
