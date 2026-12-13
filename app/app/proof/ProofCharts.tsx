"use client";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Results } from "@/lib/results";

const EN = "#64748b";
const OR = "#c9822b";
const FIX = "#0f6b5f";

/** Accuracies may arrive as 0-1 fractions or 0-100 percents. */
function pct(v: number): number {
  return v <= 1 ? v * 100 : v;
}
const fmtPct = (v: number) => `${v.toFixed(1)}%`;
const fmtSigned = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}`;
const inr = (usd: number) => `≈ ₹${(usd * 84).toFixed(usd * 84 < 1 ? 3 : 2)}`;

function Pending({ label }: { label: string }) {
  return (
    <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-black/15 bg-paper/60 text-sm text-muted">
      {label}: pending
    </div>
  );
}

function Card({ id, title, subtitle, children }: { id: string; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white border border-black/5 shadow-sm p-5 space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">{id}</p>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function Bars({ data, unit = "%", max = 100 }: { data: { name: string; value: number; color: string }[]; unit?: string; max?: number }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#0000000f" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
          <YAxis domain={[0, max]} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <Tooltip
            cursor={{ fill: "#0000000a" }}
            formatter={(v) => [`${Number(v).toFixed(unit === "%" ? 1 : 2)}${unit}`, ""]}
          />
          <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={72} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
            <LabelList
              dataKey="value"
              position="top"
              formatter={(v) => `${Number(v).toFixed(unit === "%" ? 1 : 2)}${unit}`}
              style={{ fontSize: 12, fontWeight: 600, fill: "#1c2b2a" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string | null; sub?: string }) {
  return (
    <div className="rounded-xl bg-paper p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${value === null ? "text-muted/60 text-base" : ""}`}>
        {value ?? "pending"}
      </p>
      {value !== null && sub && <p className="text-xs text-muted tabular-nums">{sub}</p>}
    </div>
  );
}

/** "p = 0.12 (not yet significant)" style text. */
function pText(p: number): string {
  const v = p < 0.001 ? "p < 0.001" : `p = ${p.toFixed(p < 0.01 ? 3 : 2)}`;
  return p >= 0.05 ? `${v} (not yet significant)` : `${v} (significant at 0.05)`;
}

export default function ProofCharts({ results: r, lexiconSize }: { results: Results; lexiconSize: number }) {
  const e1 = r.e1;
  const gap = e1 ? pct(e1.en_acc) - pct(e1.or_acc) : null;
  const p = r.prune;
  const qc = r.translation_qc;
  const hitRatio = p?.calls && p.cache_hits !== undefined ? (p.cache_hits / p.calls) * 100 : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Card id="E1" title="The Odia gap" subtitle="Same MCQs, same model: English vs Odia accuracy">
          {e1 ? (
            <>
              <Bars
                data={[
                  { name: "English", value: pct(e1.en_acc), color: EN },
                  { name: "Odia", value: pct(e1.or_acc), color: OR },
                ]}
              />
              <p className="text-sm text-muted">
                Gap: <span className="font-semibold text-ink">{gap!.toFixed(1)} points</span>
                {e1.n ? ` · n = ${e1.n} questions` : ""}
                {e1.model ? ` · ${e1.model}` : ""}
              </p>
            </>
          ) : (
            <Pending label="E1" />
          )}
        </Card>

        <Card id="E2" title="Fix A: Odia context" subtitle="Odia accuracy with Adaption-invented Odia notes retrieved as context">
          {r.e2 ? (
            <>
            <Bars
              data={[
                ...(e1 ? [{ name: "Odia", value: pct(e1.or_acc), color: OR }] : []),
                { name: "Odia + context", value: pct(r.e2.or_acc_with_context), color: FIX },
              ]}
            />
            <p className="text-sm text-muted">
              {e1 ? (
                <>
                  Change vs plain Odia:{" "}
                  <span className="font-semibold text-ink">
                    {fmtSigned(pct(r.e2.or_acc_with_context) - pct(e1.or_acc))} points
                  </span>
                </>
              ) : null}
              {r.e2.n ? `${e1 ? " · " : ""}n = ${r.e2.n} questions` : ""}
              {r.e2.p_value !== undefined ? ` · ${pText(r.e2.p_value)}` : ""}
            </p>
            {r.e2.fixed !== undefined && r.e2.broke !== undefined && (
              <p className="text-xs text-muted">
                Context turned {r.e2.fixed} wrong answers right and {r.e2.broke} right answers wrong (McNemar exact test).
              </p>
            )}
            </>
          ) : (
            <Pending label="E2" />
          )}
        </Card>

        <Card
          id="E3"
          title="Term Lens"
          subtitle={`${lexiconSize} Odia science terms → English, generated with Adaption Invent. Matched terms are sent to the model as hints.`}
        >
          {r.e3 ? (
            <>
              <Bars
                data={[
                  ...(e1 ? [{ name: "Odia", value: pct(e1.or_acc), color: OR }] : []),
                  { name: "+ hints", value: pct(r.e3.or_acc_hints), color: FIX },
                  ...(r.e3.or_acc_hints_ctx !== undefined
                    ? [{ name: "+ hints + notes", value: pct(r.e3.or_acc_hints_ctx), color: FIX }]
                    : []),
                ]}
              />
              <p className="text-sm text-muted">
                {e1 ? (
                  <>
                    Change vs plain Odia:{" "}
                    <span className="font-semibold text-ink">{fmtSigned(pct(r.e3.or_acc_hints) - pct(e1.or_acc))} points</span>
                  </>
                ) : null}
                {r.e3.n ? `${e1 ? " · " : ""}n = ${r.e3.n} questions` : ""}
              </p>
              {r.e3.hints?.p_value !== undefined && (
                <p className="text-xs text-muted">
                  Hints: {r.e3.hints.fixed !== undefined ? `fixed ${r.e3.hints.fixed}, broke ${r.e3.hints.broke}, ` : ""}
                  {pText(r.e3.hints.p_value)}.
                  {r.e3.hints_ctx?.p_value !== undefined
                    ? ` Hints + notes: ${r.e3.hints_ctx.fixed !== undefined ? `fixed ${r.e3.hints_ctx.fixed}, broke ${r.e3.hints_ctx.broke}, ` : ""}${pText(r.e3.hints_ctx.p_value)}.`
                    : ""}{" "}
                  McNemar exact test vs plain Odia.
                </p>
              )}
            </>
          ) : (
            <Pending label="E3 (Odia accuracy with term hints)" />
          )}
        </Card>

        <Card id="E5" title="Explanation quality" subtitle="LLM-judge score (1-5) on Odia explanations, base vs with Adaption data">
          {r.e5 ? (
            <Bars
              unit=""
              max={5}
              data={[
                { name: "Base", value: r.e5.base, color: OR },
                { name: "With Adaption", value: r.e5.adapted, color: FIX },
              ]}
            />
          ) : (
            <Pending label="E5" />
          )}
        </Card>
      </div>

      <Card id="E4" title="Translation fidelity" subtitle="Share of Odia questions whose back-translation an LLM judged faithful to the English">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Stat label="Faithful" value={r.e4 ? fmtPct(pct(r.e4.fidelity_pct)) : null} />
          <Stat
            label="Gap on faithful-only"
            value={
              r.e4?.e1_on_faithful
                ? `${fmtPct(pct(r.e4.e1_on_faithful.en_acc))} vs ${fmtPct(pct(r.e4.e1_on_faithful.or_acc))}`
                : null
            }
          />
          <Stat label="Faithful questions" value={r.e4?.e1_on_faithful ? String(r.e4.e1_on_faithful.n) : null} />
        </div>
        <p className="text-sm text-muted">
          {r.e4?.e1_on_faithful
            ? `Re-scoring E1 on only the faithfully translated questions (English vs Odia) checks that the gap is not just translation error. `
            : "Re-scoring E1 on faithfully translated questions only: pending. "}
          {r.e4?.judge_model ? `Judge: ${r.e4.judge_model}.` : ""}
        </p>
      </Card>

      <Card id="QC" title="Translation QC" subtitle="Automatic checks on the Adaption Odia translation before any question is used">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="Pairs translated" value={qc?.pairs !== undefined ? String(qc.pairs) : null} />
          <Stat label="Usable" value={qc?.usable !== undefined ? String(qc.usable) : null} />
          <Stat label="Duplicate options (dropped)" value={qc?.duplicate_options !== undefined ? String(qc.duplicate_options) : null} />
          <Stat label="Answer key changed" value={qc?.answer_letter_changed !== undefined ? String(qc.answer_letter_changed) : null} />
        </div>
      </Card>

      <Card id="Prune" title="Cost, cache and receipts" subtitle="Totals across every LLM call routed through the Prune gateway">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="LLM calls" value={p?.calls !== undefined ? String(p.calls) : null} />
          <Stat label="Cache hit ratio" value={hitRatio !== null ? fmtPct(hitRatio) : null} />
          <Stat label="Total cost" value={p?.total_cost_usd !== undefined ? `$${p.total_cost_usd.toFixed(4)}` : null} sub={p?.total_cost_usd !== undefined ? inr(p.total_cost_usd) : undefined} />
          <Stat label="Saved" value={p?.saved_usd !== undefined ? `$${p.saved_usd.toFixed(4)}` : null} sub={p?.saved_usd !== undefined ? inr(p.saved_usd) : undefined} />
        </div>
      </Card>

      <Card id="ArgosX" title="Security scan" subtitle="ArgosX scan of the deployed URL, before and after fixes">
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Before" value={r.argos ? String(r.argos.before) : null} />
          <Stat label="After" value={r.argos ? String(r.argos.after) : null} />
        </div>
      </Card>
    </div>
  );
}
