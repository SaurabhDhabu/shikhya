/**
 * Renders Prune's prune_metadata defensively: its exact shape is not known yet,
 * so we look for likely keys and fall back to a raw view.
 */
type Props = { prune: unknown; mock?: boolean };

function pick(obj: Record<string, unknown>, keys: string[]): unknown {
  for (const k of keys) {
    if (k in obj && obj[k] !== null && obj[k] !== undefined) return obj[k];
  }
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const found = pick(v as Record<string, unknown>, keys);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

function fmtCost(v: unknown): string {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (Number.isFinite(n)) return `$${n < 0.01 ? n.toFixed(6) : n.toFixed(4)}`;
  return "n/a";
}

function fmtCached(v: unknown): string {
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "string") return /hit|true|yes/i.test(v) ? "yes" : "no";
  return "n/a";
}

export default function PruneChip({ prune, mock }: Props) {
  if (mock) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-dashed border-accent/60 bg-accent/10 px-3 py-1 text-xs text-ink">
        <span className="font-semibold">Prune receipt</span>
        <span>mock mode: no gateway call made</span>
      </div>
    );
  }
  if (!prune || typeof prune !== "object") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1 text-xs text-muted">
        <span className="font-semibold text-ink">Prune receipt</span>
        <span>no metadata returned</span>
      </div>
    );
  }
  const p = prune as Record<string, unknown>;
  const cost = pick(p, ["cost", "cost_usd", "total_cost", "total_cost_usd"]);
  const cached = pick(p, ["cached", "cache_hit", "cache", "from_cache"]);
  const sig = pick(p, ["receipt_signature", "signature"]);
  const sigStr = typeof sig === "string" ? sig : undefined;

  return (
    <details className="group text-xs">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-brand/30 bg-brand-soft px-3 py-1 text-ink">
        <span className="font-semibold text-brand">Prune receipt</span>
        <span>cost {fmtCost(cost)}</span>
        <span aria-hidden>·</span>
        <span>cached {fmtCached(cached)}</span>
        <span aria-hidden>·</span>
        <span className="font-mono">{sigStr ? `${sigStr.slice(0, 10)}…${sigStr.slice(-6)}` : "no signature"}</span>
      </summary>
      <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-white p-3 text-[11px] text-muted border border-black/5">
        {JSON.stringify(p, null, 2).slice(0, 4000)}
      </pre>
    </details>
  );
}
