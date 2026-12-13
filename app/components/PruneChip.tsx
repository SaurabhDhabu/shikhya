/**
 * Renders Prune's prune_metadata. Known fields: cache_hit, cost_with_prune_usd,
 * cost_without_prune_usd, cost_saved_usd, provider, receipt_signature,
 * receipt_signed_at, receipt_signing_key_id, receipt_request_id.
 * Every field is optional here: anything missing is simply not shown.
 */
type Props = { prune: unknown; mock?: boolean };

const USD_TO_INR = 84;

function num(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function bool(v: unknown): boolean | undefined {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return /^(true|yes|hit)$/i.test(v);
  return undefined;
}

export function fmtInr(usd: number): string {
  const inr = usd * USD_TO_INR;
  if (inr === 0) return "₹0";
  if (inr < 0.01) return `₹${inr.toFixed(4)}`;
  if (inr < 1) return `₹${inr.toFixed(3)}`;
  return `₹${inr.toFixed(2)}`;
}

function truncate(s: string, head = 12, tail = 8) {
  return s.length > head + tail + 1 ? `${s.slice(0, head)}…${s.slice(-tail)}` : s;
}

function fmtTime(s: string): string {
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" }) + " IST";
}

export default function PruneChip({ prune, mock }: Props) {
  if (mock) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-dashed border-accent/60 bg-accent/10 px-3 py-1 text-xs text-ink">
        <span className="font-semibold">Prune</span>
        <span>mock mode: no gateway call made</span>
      </div>
    );
  }
  if (!prune || typeof prune !== "object" || Array.isArray(prune)) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1 text-xs text-muted">
        <span className="font-semibold text-ink">Prune</span>
        <span>no receipt returned</span>
      </div>
    );
  }

  const p = prune as Record<string, unknown>;
  const cacheHit = bool(p.cache_hit) === true;
  const cost = num(p.cost_with_prune_usd);
  const costWithout = num(p.cost_without_prune_usd);
  const saved = num(p.cost_saved_usd);
  const provider = str(p.provider);
  const sig = str(p.receipt_signature);
  const signedAt = str(p.receipt_signed_at);
  const keyId = str(p.receipt_signing_key_id);
  const requestId = str(p.receipt_request_id);
  const hasReceipt = Boolean(sig || signedAt || keyId || requestId);

  return (
    <div className="flex flex-col items-start gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-brand px-2.5 py-1 font-semibold text-white">Prune</span>
        {cacheHit ? (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-900">cache hit ⚡ ₹0</span>
        ) : cost !== undefined ? (
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-ink tabular-nums" title={`$${cost} at ₹${USD_TO_INR}/USD`}>
            ≈ {fmtInr(cost)}
          </span>
        ) : null}
        {!cacheHit && saved !== undefined && saved > 0 && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800 tabular-nums">saved ≈ {fmtInr(saved)}</span>
        )}
        {provider && <span className="rounded-full bg-black/5 px-2.5 py-1 text-muted">{provider}</span>}
      </div>
      {hasReceipt && (
        <details className="group w-full max-w-full">
          <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800">
            Signed receipt ✓ <span className="transition group-open:rotate-90" aria-hidden>›</span>
          </summary>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-black/5 bg-white p-3 text-[11px] text-muted">
            {sig && (
              <>
                <dt className="font-medium text-ink">Signature</dt>
                <dd className="break-all font-mono" title={sig}>{truncate(sig)}</dd>
              </>
            )}
            {signedAt && (
              <>
                <dt className="font-medium text-ink">Signed at</dt>
                <dd>{fmtTime(signedAt)}</dd>
              </>
            )}
            {keyId && (
              <>
                <dt className="font-medium text-ink">Key id</dt>
                <dd className="break-all font-mono">{keyId}</dd>
              </>
            )}
            {requestId && (
              <>
                <dt className="font-medium text-ink">Request id</dt>
                <dd className="break-all font-mono">{requestId}</dd>
              </>
            )}
            {costWithout !== undefined && (
              <>
                <dt className="font-medium text-ink">Without Prune</dt>
                <dd className="tabular-nums">≈ {fmtInr(costWithout)}</dd>
              </>
            )}
          </dl>
        </details>
      )}
    </div>
  );
}
