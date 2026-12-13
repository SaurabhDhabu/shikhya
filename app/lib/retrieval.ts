import "server-only";
import { promises as fs } from "fs";
import path from "path";

/**
 * Optional retrieval over a data/*.jsonl file: health_notes.jsonl (Adaption ASHA
 * notes, {"prompt","completion"} per line; the default) or odia_context.jsonl
 * (science notes). Simple keyword overlap, top-k. If the file is absent,
 * retrieval is a no-op and groundingAvailable is false.
 */
export type ContextFile = "health_notes.jsonl" | "odia_context.jsonl";
const fileFor = (f: ContextFile) => path.join(process.cwd(), "data", f);
const MAX_ROW_CHARS = 1200;

type Row = { text: string; tokens: Set<string> };
const caches = new Map<string, { mtimeMs: number; rows: Row[] }>();

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((t) => t.length > 1);
}

function rowText(obj: unknown): string {
  if (typeof obj === "string") return obj;
  if (obj && typeof obj === "object") {
    const o = obj as Record<string, unknown>;
    for (const k of ["text", "content", "explanation", "output", "completion"]) {
      if (typeof o[k] === "string") {
        const prefix = typeof o.prompt === "string" ? `${o.prompt}\n` : "";
        return prefix + (o[k] as string);
      }
    }
    return JSON.stringify(o);
  }
  return "";
}

async function load(name: ContextFile): Promise<Row[]> {
  const FILE = fileFor(name);
  const cache = caches.get(FILE) ?? null;
  let stat;
  try {
    stat = await fs.stat(FILE);
  } catch {
    return [];
  }
  if (cache && cache.mtimeMs === stat.mtimeMs) return cache.rows;
  const raw = await fs.readFile(FILE, "utf8");
  const rows: Row[] = [];
  for (const line of raw.split("\n")) {
    const l = line.trim();
    if (!l) continue;
    try {
      const text = rowText(JSON.parse(l)).slice(0, MAX_ROW_CHARS);
      if (text) rows.push({ text, tokens: new Set(tokenize(text)) });
    } catch {
      // skip malformed line
    }
  }
  caches.set(FILE, { mtimeMs: stat.mtimeMs, rows });
  return rows;
}

/** True when the Adaption Odia notes file is present and has at least one row. */
export async function contextAvailable(file: ContextFile = "health_notes.jsonl"): Promise<boolean> {
  return (await load(file)).length > 0;
}

export async function retrieve(query: string, k = 3, file: ContextFile = "health_notes.jsonl"): Promise<string[]> {
  const rows = await load(file);
  if (rows.length === 0) return [];
  const q = new Set(tokenize(query));
  if (q.size === 0) return [];
  return rows
    .map((r) => {
      let score = 0;
      for (const t of q) if (r.tokens.has(t)) score++;
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.r.text);
}
