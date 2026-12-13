"use client";
import { useMemo, useState } from "react";
import type { Question } from "@/lib/questions";
import PruneChip from "@/components/PruneChip";
import Markdown from "@/components/Markdown";
import { TermLensText } from "@/components/TermLens";

const SUBJECTS = [
  { key: "Physics", odia: "ପଦାର୍ଥ ବିଜ୍ଞାନ" },
  { key: "Chemistry", odia: "ରସାୟନ ବିଜ୍ଞାନ" },
  { key: "Biology", odia: "ଜୀବ ବିଜ୍ଞାନ" },
] as const;
const OR_LETTERS = ["କ", "ଖ", "ଗ", "ଘ"];
const EN_LETTERS = ["A", "B", "C", "D"];

type Explain = { text: string; prune: unknown; mock: boolean; hints: number } | null;

export default function ScienceClient({ questions }: { questions: Question[] }) {
  const [subject, setSubject] = useState<Question["subject"]>("Physics");
  const [idx, setIdx] = useState(0);
  const [showEn, setShowEn] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [explain, setExplain] = useState<Explain>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pool = useMemo(() => questions.filter((q) => q.subject === subject), [questions, subject]);
  const q = pool.length ? pool[idx % pool.length] : null;

  function reset() {
    setPicked(null);
    setChecked(false);
    setExplain(null);
    setError(null);
    setLoading(false);
  }

  function chooseSubject(s: Question["subject"]) {
    setSubject(s);
    setIdx(0);
    reset();
  }

  async function check() {
    if (!q || picked === null) return;
    setChecked(true);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: q.id, termLens: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not load explanation");
      setExplain({
        text: data.explanation,
        prune: data.prune,
        mock: Boolean(data.mock),
        hints: Array.isArray(data.terms) ? data.terms.length : 0,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load explanation");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Science practice (method validation set)</h1>
        <p className="odia text-muted">ଗୋଟିଏ ପ୍ରଶ୍ନ, ଗୋଟିଏ ପଦକ୍ଷେପ</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Subject">
        {SUBJECTS.map((s) => (
          <button
            key={s.key}
            role="tab"
            aria-selected={subject === s.key}
            onClick={() => chooseSubject(s.key)}
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-medium border transition ${
              subject === s.key ? "bg-brand text-white border-brand" : "bg-white border-black/10 hover:border-brand/40"
            }`}
          >
            {s.key} <span className="odia opacity-80">· {s.odia}</span>
          </button>
        ))}
      </div>

      {!q ? (
        <p className="rounded-2xl bg-white p-6 text-muted border border-black/5">No questions for this subject yet.</p>
      ) : (
        <article className="rounded-2xl bg-white border border-black/5 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Question {(idx % pool.length) + 1} of {pool.length}
            </span>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
              <span>English</span>
              <button
                type="button"
                role="switch"
                aria-checked={showEn}
                onClick={() => setShowEn((v) => !v)}
                className={`relative h-6 w-11 rounded-full transition ${showEn ? "bg-brand" : "bg-black/15"}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${showEn ? "left-5.5" : "left-0.5"}`}
                />
              </button>
            </label>
          </div>

          <div className={`grid gap-4 ${showEn ? "sm:grid-cols-2" : ""}`}>
            <TermLensText key={q.id} text={q.or.question} className="odia text-lg" />
            {showEn && (
              <p className="text-base text-muted border-t sm:border-t-0 sm:border-l border-black/10 pt-3 sm:pt-0 sm:pl-4">
                {q.en.question}
              </p>
            )}
          </div>

          <ul className="space-y-2">
            {q.or.options.map((opt, i) => {
              const isAnswer = i === q.answer;
              const isPicked = i === picked;
              let cls = "border-black/10 bg-white hover:border-brand/40";
              if (!checked && isPicked) cls = "border-brand bg-brand-soft";
              if (checked && isAnswer) cls = "border-emerald-600 bg-emerald-50";
              if (checked && isPicked && !isAnswer) cls = "border-rose-500 bg-rose-50";
              return (
                <li key={i}>
                  <button
                    type="button"
                    disabled={checked}
                    onClick={() => setPicked(i)}
                    className={`w-full min-h-12 text-left rounded-xl border px-4 py-3 transition ${cls}`}
                  >
                    <div className={`grid gap-2 ${showEn ? "sm:grid-cols-2" : ""}`}>
                      <span className="odia">
                        <span className="font-semibold mr-2">{OR_LETTERS[i]}.</span>
                        {opt}
                      </span>
                      {showEn && (
                        <span className="text-sm text-muted">
                          <span className="font-semibold mr-2">{EN_LETTERS[i]}.</span>
                          {q.en.options[i]}
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center gap-3">
            {!checked ? (
              <button
                type="button"
                onClick={check}
                disabled={picked === null}
                className="min-h-11 rounded-full bg-brand px-6 py-2 text-white font-medium disabled:opacity-40"
              >
                Check answer <span className="odia">· ଉତ୍ତର ଯାଞ୍ଚ</span>
              </button>
            ) : (
              <>
                <span className={`odia font-semibold ${picked === q.answer ? "text-emerald-700" : "text-rose-600"}`}>
                  {picked === q.answer ? "ଠିକ୍ ଉତ୍ତର!" : `ଭୁଲ୍। ଠିକ୍ ଉତ୍ତର: ${OR_LETTERS[q.answer]}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIdx((i) => i + 1);
                    reset();
                  }}
                  className="min-h-11 rounded-full border border-brand/30 px-5 py-2 text-brand font-medium hover:bg-brand-soft"
                >
                  Next question →
                </button>
              </>
            )}
          </div>

          {checked && (
            <section className="rounded-xl bg-paper p-4 space-y-3" aria-live="polite">
              <h2 className="odia font-semibold text-brand">ବ୍ୟାଖ୍ୟା (Explanation)</h2>
              {loading && <p className="text-sm text-muted animate-pulse">Writing an Odia explanation…</p>}
              {error && <p className="text-sm text-rose-600">{error}</p>}
              {explain && (
                <>
                  <Markdown text={explain.text} className="odia" />
                  {explain.hints > 0 && (
                    <p className="text-xs text-muted">
                      Term Lens sent {explain.hints} Odia→English term hint{explain.hints === 1 ? "" : "s"} with this question
                    </p>
                  )}
                  <PruneChip prune={explain.prune} mock={explain.mock} />
                </>
              )}
            </section>
          )}
        </article>
      )}
    </div>
  );
}
