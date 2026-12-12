import type { Metadata } from "next";
import { connection } from "next/server";
import { loadResults } from "@/lib/results";
import ProofCharts from "./ProofCharts";

export const metadata: Metadata = { title: "Proof · Shikhya" };

const SPONSORS = [
  {
    name: "Adaption",
    role: "Data and model",
    items: [
      "Translate the English NEET question set into Odia (answer keys unchanged)",
      "Invent an Odia worked-explanation and glossary dataset",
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
      "Spend cap per student, so AI cost can never overrun a school's budget",
    ],
  },
  {
    name: "Gnani.ai",
    role: "Odia voice",
    items: ["Speech-to-text for spoken doubts (Hindi fallback)", "Text-to-speech to read answers aloud"],
  },
  {
    name: "ArgosX",
    role: "Security",
    items: ["Automated scan of the deployed URL; fix the findings and rescan"],
  },
];

export default async function ProofPage() {
  await connection();
  const results = await loadResults();
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">Proof</h1>
        <p className="text-muted">
          Every number here is read from the eval output. Anything not yet measured shows as <em>pending</em>.
        </p>
      </div>

      <ProofCharts results={results} />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Architecture: who does what</h2>
        <div className="rounded-2xl bg-white border border-black/5 p-4 text-sm text-muted">
          <ol className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Student</span> (text or voice)</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Gnani</span> STT</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Shikhya API</span> + Adaption Odia context</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2"><span className="text-ink font-medium">Prune</span> → LLM</li>
            <li aria-hidden className="hidden sm:block">→</li>
            <li className="rounded-lg bg-paper px-3 py-2">Odia answer + receipt (+ Gnani TTS)</li>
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
