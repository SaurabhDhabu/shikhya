import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";

/**
 * Reads data/results.json written by the eval pipeline. Every key is optional;
 * anything missing or malformed is treated as "pending". Nothing is invented.
 */
const num = z.number().finite();
const opt = <T extends z.ZodType>(s: T) => s.optional().catch(undefined);

const Schema = z.object({
  e1: opt(z.object({ en_acc: num, or_acc: num, n: num.optional() })),
  e2: opt(z.object({ or_acc_with_context: num })),
  e3: opt(z.object({ base: num, adapted: num })),
  e4: opt(z.object({ fidelity_pct: num })),
  e5: opt(z.object({ base: num, adapted: num })),
  prune: opt(
    z.object({
      calls: num.optional(),
      cache_hits: num.optional(),
      total_cost_usd: num.optional(),
      saved_usd: num.optional(),
    }),
  ),
  argos: opt(z.object({ before: z.union([num, z.string().max(40)]), after: z.union([num, z.string().max(40)]) })),
});

export type Results = z.infer<typeof Schema>;

export async function loadResults(): Promise<Results> {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "data", "results.json"), "utf8");
    const parsed = Schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}
