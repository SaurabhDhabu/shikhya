import "server-only";
import { z } from "zod";
// Static import: bundled at build time, so it always ships with the serverless
// deployment (no runtime fs read, no file-tracing surprises on Vercel).
import rawResults from "@/data/results.json";

/**
 * Reads data/results.json written by the eval pipeline. Every key is optional;
 * anything missing or malformed is treated as "pending". Nothing is invented.
 */
const num = z.number().finite();
const opt = <T extends z.ZodType>(s: T) => s.optional().catch(undefined);

const Schema = z.object({
  e1: opt(z.object({ en_acc: num, or_acc: num, n: opt(num), model: opt(z.string().max(120)) })),
  e2: opt(
    z.object({ or_acc_with_context: num, n: opt(num), p_value: opt(num), fixed: opt(num), broke: opt(num) }),
  ),
  // Term Lens: Odia accuracy with lexicon term hints, and with hints + Adaption notes.
  e3: opt(
    z.object({
      or_acc_hints: num,
      or_acc_hints_ctx: opt(num),
      n: opt(num),
      hints: opt(z.object({ fixed: opt(num), broke: opt(num), p_value: opt(num) })),
      hints_ctx: opt(z.object({ fixed: opt(num), broke: opt(num), p_value: opt(num) })),
    }),
  ),
  // ASHA health set (300 MedMCQA questions, Odia by Adaption). Written by the health eval when it finishes.
  health: opt(
    z.object({
      e1: opt(
        z.object({
          en_acc: num,
          or_acc: num,
          n: opt(num),
          model: opt(z.string().max(120)),
          p_value: opt(num),
          en_only_right: opt(num),
          or_only_right: opt(num),
        }),
      ),
      e4: opt(
        z.object({
          fidelity_pct: num,
          n: opt(num),
          judge_model: opt(z.string().max(120)),
          e1_on_faithful: opt(z.object({ n: num, en_acc: num, or_acc: num })),
        }),
      ),
      by_topic: opt(z.record(z.string().max(60), z.object({ n: num, en: num, or: num }))),
    }),
  ),
  e4: opt(
    z.object({
      fidelity_pct: num,
      judge_model: opt(z.string().max(120)),
      e1_on_faithful: opt(z.object({ n: num, en_acc: num, or_acc: num })),
    }),
  ),
  e5: opt(z.object({ base: num, adapted: num })),
  prune: opt(
    z.object({
      calls: opt(num),
      cache_hits: opt(num),
      total_cost_usd: opt(num),
      saved_usd: opt(num),
    }),
  ),
  translation_qc: opt(
    z.object({
      pairs: opt(num),
      duplicate_options: opt(num),
      answer_letter_changed: opt(num),
      usable: opt(num),
    }),
  ),
  argos: opt(z.object({ before: z.union([num, z.string().max(40)]), after: z.union([num, z.string().max(40)]) })),
});

export type Results = z.infer<typeof Schema>;

/** Accuracies may arrive as 0-1 fractions or 0-100 percents. */
export function toPct(v: number): number {
  return v <= 1 ? v * 100 : v;
}

export function loadResults(): Results {
  const parsed = Schema.safeParse(rawResults);
  return parsed.success ? parsed.data : {};
}

/** The headline gap, in percent and points, or null if E1 has not run. */
export function headlineGap(r: Results): { en: number; or: number; gap: number; n?: number } | null {
  if (!r.e1) return null;
  const en = toPct(r.e1.en_acc);
  const or = toPct(r.e1.or_acc);
  return { en, or, gap: en - or, n: r.e1.n };
}

/** The health (ASHA) English vs Odia gap, or null while the health eval is still running. */
export function healthGap(
  r: Results,
): { en: number; or: number; gap: number; n?: number; model?: string; p?: number } | null {
  const e = r.health?.e1;
  if (!e) return null;
  const en = toPct(e.en_acc);
  const or = toPct(e.or_acc);
  return { en, or, gap: en - or, n: e.n, model: e.model, p: e.p_value };
}

/** Published benchmark, not ours: MILU (arXiv 2411.02538, NAACL 2025), 5-shot, general knowledge. */
export const MILU = { model: "GPT-4o-mini", en: 70.52, or: 47.31, cite: "MILU benchmark, arXiv 2411.02538 (NAACL 2025)" } as const;

/** "p = 0.12 (not yet significant)" style text. */
export function pText(p: number): string {
  const v = p < 0.001 ? "p < 0.001" : `p = ${p.toFixed(p < 0.01 ? 3 : p < 0.05 ? 3 : 2)}`;
  return p >= 0.05 ? `${v} (not yet significant)` : `${v} (significant at 0.05)`;
}
