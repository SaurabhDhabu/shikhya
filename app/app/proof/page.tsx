import type { Metadata } from "next";
import Link from "next/link";
import { MILU, headlineGap, healthGap, loadResults, toPct } from "@/lib/results";
import { DEMO_DOUBT, compareHref } from "@/lib/samples";
import { HEALTH_QUESTIONS, HEALTH_TOPICS } from "@/lib/health";
import ProofCharts from "./ProofCharts";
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
  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Proof · ପ୍ରମାଣ</p>
        <h1 className="text-2xl sm:text-4xl font-semibold leading-tight tracking-tight">
          {hg ? (
            <>
              Same AI, same {hg.n ?? HEALTH_QUESTIONS.length} ASHA questions:{" "}
              <span className="whitespace-nowrap">{hg.en.toFixed(1)}% in English,</span>{" "}
              <span className="whitespace-nowrap text-accent">{hg.or.toFixed(1)}% in Odia.</span>
            </>
          ) : (
            <>How much worse is AI in Odia on ASHA health questions? We measure it.</>
          )}
        </h1>
        <p className="text-muted">
          Every number on this page is read from the eval output file. Anything still running shows as <em>measuring…</em>{" "}
          and anything not done as <em>pending</em>.
        </p>
      </section>

      <section className="rounded-2xl bg-white border border-accent/30 shadow-sm p-5 space-y-4" aria-labelledby="health">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">Health · ASHA set</p>
          <h2 id="health" className="text-lg font-semibold">English vs Odia on {HEALTH_QUESTIONS.length} ASHA-level questions</h2>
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
          {hg ? `Gap: ${hg.gap.toFixed(1)} points${hg.n ? ` · n = ${hg.n}` : ""}${hg.model ? ` · ${hg.model}` : ""}. ` : ""}
          Published reference (not ours): {MILU.model} scores {MILU.en.toFixed(1)}% in English vs {MILU.or.toFixed(1)}% in
          Odia on general knowledge ({MILU.cite}).
        </p>
      </section>

      <section className="rounded-2xl border border-brand/20 bg-white p-5 shadow-sm space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Live example</p>
        <p className="odia text-xl font-medium">{DEMO_DOUBT}</p>
        <p className="text-sm text-muted">
          &ldquo;How do we make ORS for diarrhoea?&rdquo; asked in Odia. Run it both ways, live through Prune: the plain
          model, and Shikhya, the same model with health Term Lens hints and Adaption ASHA notes.
        </p>
        <Link
          href={compareHref(DEMO_DOUBT)}
          className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 py-2 font-medium text-white hover:opacity-90"
        >
          Run it live: Plain vs Shikhya →
        </Link>
      </section>

      <section className="space-y-4" aria-labelledby="method">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">Method validation · science set</p>
          <h2 id="method" className="text-xl font-semibold">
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

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Sponsors: who does what</h2>
        <div className="rounded-2xl bg-white border border-black/5 p-4 text-sm text-muted">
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
            <div key={s.name} className="rounded-2xl bg-white border border-black/5 shadow-sm p-5">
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

      <section className="rounded-2xl bg-white border border-black/5 shadow-sm p-5 space-y-2" aria-labelledby="licences">
        <h2 id="licences" className="text-lg font-semibold">Data &amp; licences</h2>
        <ul className="list-disc pl-5 text-sm text-ink space-y-1">
          <li>Health questions: MedMCQA (MIT / Apache-2.0).</li>
          <li>Science validation questions: SciQ (CC BY-NC 3.0).</li>
          <li>Danger signs and home-visit guidance: NHM ASHA modules (Module 6–7, HBNC; ASHA Induction Module), paraphrased with citation, not redistributed.</li>
          <li>Odia content is machine-generated (Adaption) and pending native-speaker and clinical review.</li>
          <li>Published benchmark cited: MILU, arXiv 2411.02538 (NAACL 2025).</li>
        </ul>
      </section>
    </div>
  );
}
