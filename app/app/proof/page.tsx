import type { Metadata } from "next";
import Link from "next/link";
import { headlineGap, loadResults } from "@/lib/results";
import { PHOTOSYNTHESIS_DOUBT, compareHref } from "@/lib/samples";
import ProofCharts from "./ProofCharts";
import { LEXICON_SIZE } from "@/lib/termlens";

export const metadata: Metadata = { title: "Proof · Shikhya" };

const SPONSORS = [
  {
    name: "Adaption",
    role: "Data and model",
    items: [
      "Translate the English science MCQ set (SciQ) into Odia; answer keys unchanged",
      "Invent an Odia worked-explanation and glossary dataset",
      `Invent a ${LEXICON_SIZE}-term Odia → English science lexicon that powers Term Lens`,
      "Improve: dedupe and quality pass on the invented data",
      "AutoScientist: LoRA fine-tune for Odia MCQ answering (if time allows)",
    ],
  },
  {
    name: "Prune",
    role: "LLM gateway",
    items: [
      "Every LLM call goes through the Prune gateway; provider keys stay in its vault",
      "Signed receipt for each call, shown under every answer",
      "Response cache: the same doubt asked twice costs nothing the second time",
    ],
  },
  {
    name: "ArgosX",
    role: "Security",
    items: ["Automated scan of the deployed URL; fix the findings and rescan"],
  },
];

export default function ProofPage() {
  const results = loadResults();
  const h = headlineGap(results);
  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Proof · ପ୍ରମାଣ</p>
        {h ? (
          <h1 className="text-2xl sm:text-4xl font-semibold leading-tight tracking-tight">
            Same AI, same {h.n ?? "set of"} questions:{" "}
            <span className="whitespace-nowrap">{h.en.toFixed(1)}% in English,</span>{" "}
            <span className="whitespace-nowrap text-accent">{h.or.toFixed(1)}% in Odia.</span>
          </h1>
        ) : (
          <h1 className="text-2xl sm:text-4xl font-semibold leading-tight tracking-tight">
            Same AI, same questions: English vs Odia accuracy is <span className="text-muted">pending</span>.
          </h1>
        )}
        <p className="text-muted">
          {h ? `A ${h.gap.toFixed(1)}-point drop when the same questions are asked in Odia. ` : ""}
          Every number on this page is read from the eval output. Anything not yet measured shows as <em>pending</em>.
        </p>
      </section>

      <section className="rounded-2xl border border-brand/20 bg-white p-5 shadow-sm space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Live example</p>
        <p className="odia text-xl font-medium">{PHOTOSYNTHESIS_DOUBT}</p>
        <p className="text-sm text-muted">
          &ldquo;What is photosynthesis?&rdquo; asked in Odia. Run it both ways, live through Prune: the plain model, and
          Shikhya, the same model with Term Lens hints and Adaption-invented Odia notes.
        </p>
        <Link
          href={compareHref(PHOTOSYNTHESIS_DOUBT)}
          className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 py-2 font-medium text-white hover:opacity-90"
        >
          Run it live: Plain vs Shikhya →
        </Link>
      </section>

      <ProofCharts results={results} lexiconSize={LEXICON_SIZE} />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Architecture: who does what</h2>
        <div className="rounded-2xl bg-white border border-black/5 p-4 text-sm text-muted">
          <ol className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Student</span> (types an Odia doubt)</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Shikhya API</span> + Adaption Odia context</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Prune</span> → LLM</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2">Odia answer + signed receipt</li>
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
      </section>
    </div>
  );
}
