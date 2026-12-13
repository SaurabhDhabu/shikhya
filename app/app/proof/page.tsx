import type { Metadata } from "next";
import Link from "next/link";
import { MILU, headlineGap, healthGap, loadResults, pText, toPct } from "@/lib/results";
import { DEMO_DOUBT, compareHref } from "@/lib/samples";
import { HEALTH_QUESTIONS, HEALTH_TOPICS } from "@/lib/health";
import Footer from "@/components/Footer";
import { Badge, Button, SectionHeading } from "@/components/ui";
import ProofCharts from "./ProofCharts";
import CostCalculator from "./CostCalculator";
import { HEALTH_LEXICON_SIZE, LEXICON_SIZE } from "@/lib/termlens";

export const metadata: Metadata = {
  title: "Proof · Shikhya for ASHAs",
  description: "Measured English vs Odia accuracy on ASHA-level health questions, the science method-validation set, and every sponsor's role.",
};

const SPONSORS = [
  {
    name: "Adaption",
    role: "Translate + invent",
    items: [
      `Translate ${HEALTH_QUESTIONS.length} ASHA-level health MCQs (MedMCQA) into Odia; answer keys unchanged`,
      "Invent Odia ASHA notes (doubt desk grounding) and an Odia health glossary for Term Lens",
      "Translate the English science MCQ set (SciQ) into Odia for method validation",
      `Invent a ${LEXICON_SIZE}-term Odia → English science lexicon (the Term Lens experiment)`,
    ],
  },
  {
    name: "Prune",
    role: "Receipts",
    items: [
      "Every LLM call goes through the Prune gateway; provider keys stay in its vault",
      "Signed cost receipt shown under every AI answer",
      "Response cache: the same doubt asked twice costs nothing the second time",
    ],
  },
  {
    name: "ArgosX",
    role: "Security",
    items: ["Automated scan of the deployed URL; fix the findings and rescan"],
  },
];

function Measuring() {
  return <span className="text-base font-medium text-muted">measuring…</span>;
}

export default function ProofPage() {
  const results = loadResults();
  const hg = healthGap(results);
  const sg = headlineGap(results);
  const fid = results.health?.e4?.fidelity_pct;
  const names = new Map(HEALTH_TOPICS.map((t) => [t.key, t]));
  const byTopic = Object.entries(results.health?.by_topic ?? {})
    .map(([key, v]) => ({ key, en: names.get(key)?.en ?? key, or: names.get(key)?.or ?? "", n: v.n, enPct: toPct(v.en), orPct: toPct(v.or) }))
    .sort((a, b) => b.enPct - b.orPct - (a.enPct - a.orPct));
  return (
    <div className="space-y-12">
      <section className="animate-rise space-y-4">
        <SectionHeading
          level={1}
          eyebrow={<>Proof · <span className="odia normal-case tracking-normal">ପ୍ରମାଣ</span></>}
          title={
            hg ? (
              <>
                Same AI, same {hg.n ?? HEALTH_QUESTIONS.length} ASHA questions:{" "}
                <span className="whitespace-nowrap">{hg.en.toFixed(1)}% in English,</span>{" "}
                <span className="whitespace-nowrap text-accent">{hg.or.toFixed(1)}% in Odia.</span>
              </>
            ) : (
              <>How much worse is AI in Odia on ASHA health questions? We measure it.</>
            )
          }
          description={
            <>
              Every number on this page is read from the eval output file. Anything still running shows as <em>measuring…</em>{" "}
              and anything not done as <em>pending</em>.
            </>
          }
        />
        <div className="flex flex-wrap gap-2">
          <Badge tone="accent">Measured by us</Badge>
          <Badge tone="neutral">Published benchmarks labelled &ldquo;not ours&rdquo;</Badge>
        </div>
      </section>

      <section className="rounded-2xl bg-white border border-accent/30 shadow-card p-5 sm:p-6 space-y-4" aria-labelledby="health">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">Health · ASHA set</p>
          <h2 id="health" className="text-xl sm:text-2xl font-semibold tracking-tight">English vs Odia on {HEALTH_QUESTIONS.length} ASHA-level questions</h2>
          <p className="text-sm text-muted">
            {HEALTH_QUESTIONS.length} MedMCQA questions across {HEALTH_TOPICS.length} ASHA topics, translated to Odia with Adaption.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-paper p-4">
            <p className="text-xs uppercase tracking-wide text-muted">English accuracy</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{hg ? `${hg.en.toFixed(1)}%` : <Measuring />}</p>
          </div>
          <div className="rounded-xl bg-paper p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Odia accuracy</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-accent">{hg ? `${hg.or.toFixed(1)}%` : <Measuring />}</p>
          </div>
          <div className="rounded-xl bg-paper p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Translation fidelity</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{fid !== undefined ? `${toPct(fid).toFixed(1)}%` : <Measuring />}</p>
          </div>
        </div>
        <p className="text-sm text-muted">
          {hg
            ? `Gap: ${hg.gap.toFixed(1)} points${hg.n ? ` · n = ${hg.n}` : ""}${hg.model ? ` · ${hg.model}` : ""}${hg.p !== undefined ? ` · ${pText(hg.p)}, McNemar exact` : ""}. `
            : ""}
          {results.health?.e1?.en_only_right !== undefined && results.health?.e1?.or_only_right !== undefined
            ? `Right only in English: ${results.health.e1.en_only_right}; right only in Odia: ${results.health.e1.or_only_right}. `
            : ""}
          {results.health?.e4?.e1_on_faithful
            ? `On the ${results.health.e4.e1_on_faithful.n} faithfully translated questions only: ${toPct(results.health.e4.e1_on_faithful.en_acc).toFixed(1)}% vs ${toPct(results.health.e4.e1_on_faithful.or_acc).toFixed(1)}%, so the gap is not translation error. `
            : ""}
          Published reference (not ours): {MILU.model} scores {MILU.en.toFixed(1)}% in English vs {MILU.or.toFixed(1)}% in
          Odia on general knowledge ({MILU.cite}).
        </p>
      </section>

      {byTopic.length > 0 && (
        <section className="rounded-2xl bg-white border border-line shadow-card p-5 sm:p-6 space-y-3" aria-labelledby="bytopic">
          <h2 id="bytopic" className="text-xl sm:text-2xl font-semibold tracking-tight">Where Odia loses most, by topic</h2>
          <ul className="space-y-3">
            {byTopic.map((t) => (
              <li key={t.key} className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span>
                    <span className="font-medium">{t.en}</span> <span className="odia text-muted">· {t.or}</span>
                  </span>
                  <span className="tabular-nums">
                    English {t.enPct.toFixed(0)}% · Odia {t.orPct.toFixed(0)}% · n = {t.n}
                  </span>
                </div>
                <div className="space-y-1" aria-hidden>
                  <div className="h-2 rounded-full bg-black/10"><div className="h-full rounded-full bg-slate-500" style={{ width: `${t.enPct}%` }} /></div>
                  <div className="h-2 rounded-full bg-black/10"><div className="h-full rounded-full bg-accent" style={{ width: `${t.orPct}%` }} /></div>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">Top bar English, bottom bar Odia. Topics listed are the ones the eval reported.</p>
        </section>
      )}

      <section className="rounded-2xl border border-brand/25 bg-white p-5 sm:p-6 shadow-card space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Live example</p>
        <p className="odia text-xl font-medium">{DEMO_DOUBT}</p>
        <p className="text-sm text-muted">
          &ldquo;How do we make ORS for diarrhoea?&rdquo; asked in Odia. Run it both ways, live through Prune: the plain
          model, and Shikhya, the same model with health Term Lens hints and Adaption ASHA notes.
        </p>
        <Button href={compareHref(DEMO_DOUBT)}>Run it live: Plain vs Shikhya →</Button>
      </section>

      <section className="space-y-4" aria-labelledby="method">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">Method validation · science set</p>
          <h2 id="method" className="text-xl sm:text-2xl font-semibold tracking-tight">
            We built and checked the method on a science set first
            {sg ? `: ${sg.en.toFixed(1)}% English vs ${sg.or.toFixed(1)}% Odia` : ""}.
          </h2>
          <p className="text-sm text-muted">
            SciQ questions translated to Odia with Adaption. E1 measures the gap, E2 and E3 test fixes, E4 checks the gap is
            not translation error. P-values are reported as they are.{" "}
            <Link href="/science" className="text-brand underline underline-offset-4">Try the science set</Link>.
          </p>
        </div>
        <ProofCharts results={results} lexiconSize={LEXICON_SIZE} />
      </section>


      {results.prune?.calls && results.prune.total_cost_usd !== undefined ? (
        <section className="rounded-2xl bg-white border border-line shadow-card p-5 sm:p-6 space-y-4" aria-labelledby="cost">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">Prune · cost &amp; caching</p>
            <h2 id="cost" className="text-xl sm:text-2xl font-semibold tracking-tight">What the AI cost, as Prune reported it</h2>
            <p className="text-sm text-muted">Prune-reported totals for the eval runs, read from results.json (₹ at 84/USD).</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-paper p-4">
              <p className="text-xs uppercase tracking-wide text-muted">Calls</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{results.prune.calls.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-xl bg-paper p-4">
              <p className="text-xs uppercase tracking-wide text-muted">Cache hits</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{results.prune.cache_hits ?? 0}</p>
            </div>
            <div className="rounded-xl bg-paper p-4">
              <p className="text-xs uppercase tracking-wide text-muted">Total cost</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">${results.prune.total_cost_usd.toFixed(4)}</p>
              <p className="text-sm text-muted tabular-nums">≈ ₹{(results.prune.total_cost_usd * 84).toFixed(2)}</p>
            </div>
            <div className="rounded-xl bg-paper p-4">
              <p className="text-xs uppercase tracking-wide text-muted">Avg per call</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">${(results.prune.total_cost_usd / results.prune.calls).toFixed(6)}</p>
              <p className="text-sm text-muted tabular-nums">≈ ₹{((results.prune.total_cost_usd / results.prune.calls) * 84).toFixed(4)}</p>
            </div>
          </div>
          {results.prune.saved_usd !== undefined && (
            <p className="text-sm text-muted">Saved by Prune cache: ${results.prune.saved_usd.toFixed(6)}.</p>
          )}
          <h3 className="font-semibold">Monthly cost for a district rollout</h3>
          <CostCalculator avgUsd={Number((results.prune.total_cost_usd / results.prune.calls).toFixed(6))} />
          <h3 className="font-semibold">Spend cap</h3>
          <p className="text-sm text-muted">
            The server rate-limits each IP address per minute: 20 requests to /api/ask and 20 to /api/explain (the AI calls),
            30 to /api/tts, 20 to /api/stt, 120 to /api/terms (no AI). Limits are in memory per server instance. We have not
            configured a Prune-side spend cap.
          </p>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">Sponsors: who does what</h2>
        <div className="rounded-2xl bg-white border border-line shadow-card p-4 text-sm text-muted">
          <ol className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">ASHA</span> (types an Odia doubt)</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Danger-sign check</span> + Adaption notes</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Prune</span> → LLM</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2">Odia answer + referral + receipt</li>
          </ol>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {SPONSORS.map((s) => (
            <div key={s.name} className="rounded-2xl bg-white border border-line shadow-card p-5">
              <div className="flex items-baseline justify-between">
                <h3 className="font-semibold text-brand">{s.name}</h3>
                <span className="text-xs uppercase tracking-wide text-muted">{s.role}</span>
              </div>
              <ul className="mt-2 space-y-1 text-sm text-ink list-disc pl-5">
                {s.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {HEALTH_LEXICON_SIZE > 0 && (
          <p className="text-sm text-muted">Health Term Lens: {HEALTH_LEXICON_SIZE} Odia health terms loaded.</p>
        )}
      </section>

      <section className="rounded-2xl bg-white border border-line shadow-card p-5 sm:p-6 space-y-2" aria-labelledby="licences">
        <h2 id="licences" className="text-xl sm:text-2xl font-semibold tracking-tight">Data &amp; licences</h2>
        <ul className="list-disc pl-5 text-sm text-ink space-y-1">
          <li>Health questions: MedMCQA (MIT / Apache-2.0).</li>
          <li>Science validation questions: SciQ (CC BY-NC 3.0).</li>
          <li>Danger signs and home-visit guidance: NHM ASHA modules (Module 6–7, HBNC; ASHA Induction Module), paraphrased with citation, not redistributed.</li>
          <li>Odia content is machine-generated (Adaption) and pending native-speaker and clinical review.</li>
          <li>Published benchmark cited: MILU, arXiv 2411.02538 (NAACL 2025).</li>
        </ul>
      </section>
      <Footer />
    </div>
  );
}
