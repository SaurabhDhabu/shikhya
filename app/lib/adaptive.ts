/**
 * Adaptive micro-training: pick the next practice question from the ASHA's
 * weakest topic. Pure, no I/O; the RNG is injected so tests are deterministic.
 *
 * Rule:
 *  - With probability `explore` (default 0.2) pick a random question (exploration).
 *  - Otherwise choose the weakest topic: untried topics first, then the lowest
 *    accuracy, ties broken by fewest attempts, then by topic key (stable).
 *  - Within the topic prefer questions not yet seen.
 *  - Never return `lastId` when any other question exists.
 */
export type TopicStat = { correct: number; attempted: number };
export type Stats = Record<string, TopicStat>;
export type QLite = { id: string; topic: string };

export function accuracy(s: TopicStat | undefined): number | null {
  if (!s || s.attempted <= 0) return null;
  return s.correct / s.attempted;
}

/** Topics ordered weakest first (untried, then lowest accuracy, then fewest attempts). */
export function rankTopics(topics: string[], stats: Stats): string[] {
  return [...new Set(topics)].sort((a, b) => {
    const sa = stats[a];
    const sb = stats[b];
    const aa = accuracy(sa);
    const ab = accuracy(sb);
    if (aa === null && ab !== null) return -1;
    if (ab === null && aa !== null) return 1;
    if (aa !== null && ab !== null && aa !== ab) return aa - ab;
    const ta = sa?.attempted ?? 0;
    const tb = sb?.attempted ?? 0;
    if (ta !== tb) return ta - tb;
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function pickOne<T>(arr: T[], rng: () => number): T {
  const i = Math.min(arr.length - 1, Math.floor(rng() * arr.length));
  return arr[i];
}

export function pickNext<Q extends QLite>(
  questions: Q[],
  stats: Stats,
  opts: { lastId?: string | null; seen?: Iterable<string>; rng?: () => number; explore?: number } = {},
): Q | null {
  const rng = opts.rng ?? Math.random;
  const explore = opts.explore ?? 0.2;
  if (questions.length === 0) return null;
  const pool = questions.length > 1 && opts.lastId ? questions.filter((q) => q.id !== opts.lastId) : questions;
  if (pool.length === 0) return questions[0];
  const seen = new Set(opts.seen ?? []);
  const fresh = (qs: Q[]) => {
    const unseen = qs.filter((q) => !seen.has(q.id));
    return unseen.length ? unseen : qs;
  };

  if (rng() < explore) return pickOne(fresh(pool), rng);

  const weakest = rankTopics(
    pool.map((q) => q.topic),
    stats,
  )[0];
  return pickOne(fresh(pool.filter((q) => q.topic === weakest)), rng);
}

/** Immutable update after an answer. */
export function record(stats: Stats, topic: string, correct: boolean): Stats {
  const s = stats[topic] ?? { correct: 0, attempted: 0 };
  return { ...stats, [topic]: { correct: s.correct + (correct ? 1 : 0), attempted: s.attempted + 1 } };
}
