"use client";
import { useEffect, useMemo, useState } from "react";
import PruneChip from "@/components/PruneChip";
import Markdown from "@/components/Markdown";
import { TermLensText } from "@/components/TermLens";
import ReferralBanner from "@/components/ReferralBanner";
import { accuracy, pickNext, record, type Stats } from "@/lib/adaptive";
import ReportOdia from "@/components/ReportOdia";
import Flashcards from "@/components/practice/Flashcards";
import SectionHeading from "@/components/ui/SectionHeading";

export type PracticeQ = {
  id: string;
  topic: string;
  en: { question: string; options: string[] };
  or: { question: string; options: string[] };
  answer: number;
};
type Topic = { key: string; en: string; or: string; count: number };

const OR_LETTERS = ["କ", "ଖ", "ଗ", "ଘ"];
const EN_LETTERS = ["A", "B", "C", "D"];
// Progress stays on this phone only: per-topic counts and seen question ids. No names, no server storage.
const STORE = "shikhya.asha.progress.v1";

type Saved = { stats: Stats; seen: string[] };
type Explain = { text: string; prune: unknown; mock: boolean; hints: number; danger: boolean } | null;

function loadSaved(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "null");
    if (v && typeof v === "object" && v.stats && Array.isArray(v.seen)) return { stats: v.stats, seen: v.seen.slice(-300) };
  } catch {
    // ignore
  }
  return { stats: {}, seen: [] };
}

export default function PracticeClient({ questions, topics }: { questions: PracticeQ[]; topics: Topic[] }) {
  const [saved, setSaved] = useState<Saved>({ stats: {}, seen: [] });
  const [q, setQ] = useState<PracticeQ | null>(null);
  const [showEn, setShowEn] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [explain, setExplain] = useState<Explain>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answered, setAnswered] = useState(0);
  const [mode, setMode] = useState<"adaptive" | "flash">("adaptive");

  const topicOf = useMemo(() => new Map(topics.map((t) => [t.key, t])), [topics]);

  // First question after loading this phone's progress (client only).
  useEffect(() => {
    const s = loadSaved();
    // Reading localStorage must wait for the client, so this one setState-on-mount is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(s);
    setQ(pickNext(questions, s.stats, { seen: s.seen }));
  }, [questions]);

  function persist(s: Saved) {
    setSaved(s);
    try {
      localStorage.setItem(STORE, JSON.stringify(s));
    } catch {
      // storage full or blocked: progress just won't persist
    }
  }

  function check() {
    if (!q || picked === null) return;
    setChecked(true);
    setAnswered((n) => n + 1);
    persist({ stats: record(saved.stats, q.topic, picked === q.answer), seen: [...saved.seen, q.id].slice(-300) });
  }

  function next() {
    setQ(pickNext(questions, saved.stats, { lastId: q?.id, seen: saved.seen }));
    setPicked(null);
    setChecked(false);
    setExplain(null);
    setError(null);
    setLoading(false);
  }

  function resetProgress() {
    persist({ stats: {}, seen: [] });
  }

  async function explainIt() {
    if (!q) return;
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
        danger: Boolean(data.danger?.danger),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load explanation");
    } finally {
      setLoading(false);
    }
  }

  const topic = q ? topicOf.get(q.topic) : undefined;
  const st = q ? saved.stats[q.topic] : undefined;

  return (
    <div className="space-y-6">
      <SectionHeading
        level={1}
        eyebrow={<>Practice · <span className="odia normal-case tracking-normal">ଅଭ୍ୟାସ</span></>}
        title="Ten minutes of Odia practice"
        description={
          <>
            <p className="odia text-ink">ଛୋଟ ଅଭ୍ୟାସ: ପରବର୍ତ୍ତୀ ପ୍ରଶ୍ନ ଆପଣଙ୍କ ଦୁର୍ବଳ ବିଷୟରୁ ଆସେ</p>
            <p className="mt-1 text-sm">
              Adaptive training on {questions.length} ASHA-level questions in {topics.length} topics. The next question comes from
              your weakest topic (1 in 5 is random). Progress is saved on this phone only.
            </p>
          </>
        }
      />

      <div role="tablist" aria-label="Practice mode" className="flex flex-wrap gap-2">
        {([
          ["adaptive", "Adaptive", "ଅଭ୍ୟାସ"],
          ["flash", "Flashcards", "ଶବ୍ଦ କାର୍ଡ"],
        ] as const).map(([k, en, or]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={mode === k}
            onClick={() => setMode(k)}
            className={`min-h-11 rounded-full px-4 py-2 font-medium border transition-colors ${mode === k ? "bg-brand text-white border-brand shadow-card" : "border-brand/30 bg-white text-brand hover:bg-brand-soft"}`}
          >
            {en} · <span className="odia">{or}</span>
          </button>
        ))}
      </div>

      {mode === "flash" ? (
        <Flashcards />
      ) : (
      <>
      {!q ? (
        <p className="rounded-2xl bg-white p-6 text-muted border border-line shadow-card animate-pulse">Loading a question…</p>
      ) : (
        <article className="animate-rise rounded-2xl bg-white border border-line shadow-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              {topic?.en} · <span className="odia normal-case">{topic?.or}</span>
              {st && st.attempted > 0 ? ` · ${st.correct}/${st.attempted} right` : " · new topic"}
            </span>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
              <span>English</span>
              <button
                type="button"
                role="switch"
                aria-checked={showEn}
                aria-label="Show English"
                onClick={() => setShowEn((v) => !v)}
                className={`relative h-6 w-11 rounded-full transition ${showEn ? "bg-brand" : "bg-black/15"}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${showEn ? "left-5.5" : "left-0.5"}`} />
              </button>
            </label>
          </div>

          <div className={`grid gap-4 ${showEn ? "sm:grid-cols-2" : ""}`}>
            <TermLensText key={q.id} text={q.or.question} className="odia text-lg" />
            {showEn && (
              <p className="text-base text-muted border-t sm:border-t-0 sm:border-l border-black/10 pt-3 sm:pt-0 sm:pl-4">{q.en.question}</p>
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
                    aria-pressed={isPicked}
                    className={`w-full min-h-12 text-left rounded-xl border px-4 py-3 transition ${cls}`}
                  >
                    <div className={`grid gap-2 ${showEn ? "sm:grid-cols-2" : ""}`}>
                      <span className="odia">
                        <span className="font-semibold mr-2">{OR_LETTERS[i]}.</span>
                        {opt}
                        {checked && isAnswer && <span className="ml-2 text-sm font-semibold text-emerald-800">✓ ଠିକ୍</span>}
                        {checked && isPicked && !isAnswer && <span className="ml-2 text-sm font-semibold text-rose-700">✗ ଭୁଲ୍</span>}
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
                className="min-h-11 rounded-full bg-brand px-6 py-2 text-white font-medium shadow-card transition-colors hover:bg-brand-strong disabled:opacity-40"
              >
                Check answer <span className="odia">· ଉତ୍ତର ଯାଞ୍ଚ</span>
              </button>
            ) : (
              <>
                <span role="status" className={`odia font-semibold ${picked === q.answer ? "text-emerald-800" : "text-rose-700"}`}>
                  {picked === q.answer ? "ଠିକ୍ ଉତ୍ତର! (Correct)" : `ଭୁଲ୍। ଠିକ୍ ଉତ୍ତର: ${OR_LETTERS[q.answer]} (Wrong)`}
                </span>
                {!explain && (
                  <button
                    type="button"
                    onClick={explainIt}
                    disabled={loading}
                    className="min-h-11 rounded-full border border-brand/30 bg-brand-soft px-5 py-2 text-brand font-medium disabled:opacity-50"
                  >
                    Explain in Odia <span className="odia">· ବୁଝାନ୍ତୁ</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={next}
                  className="min-h-11 rounded-full border border-brand/30 px-5 py-2 text-brand font-medium hover:bg-brand-soft"
                >
                  Next question →
                </button>
              </>
            )}
          </div>

          {checked && (loading || error || explain) && (
            <section className="rounded-xl bg-paper p-4 space-y-3" aria-live="polite">
              <h2 className="odia font-semibold text-brand">ବ୍ୟାଖ୍ୟା (Explanation)</h2>
              {loading && <p className="text-sm text-muted animate-pulse">Writing an Odia explanation…</p>}
              {error && <p className="text-sm text-rose-700">{error}</p>}
              {explain && (
                <>
                  {explain.danger && <ReferralBanner />}
                  <Markdown text={explain.text} className="odia" />
                  <p className="text-xs text-muted">
                    Grounded on the question source&apos;s English explanation.
                    {explain.hints > 0 ? ` Term Lens sent ${explain.hints} Odia→English term hint${explain.hints === 1 ? "" : "s"}.` : ""}
                  </p>
                  <PruneChip prune={explain.prune} mock={explain.mock} />
                </>
              )}
            </section>
          )}
          <ReportOdia key={q.id} where="practice" itemId={q.id} odiaText={`${q.or.question}\n${q.or.options.join(" | ")}`} />
        </article>
      )}

      <section className="rounded-2xl bg-white border border-black/5 shadow-sm p-5 space-y-3" aria-labelledby="mastery">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="mastery" className="text-lg font-semibold">
            Topic mastery <span className="odia text-base font-medium text-muted">· ବିଷୟ ଦକ୍ଷତା</span>
          </h2>
          <span className="text-xs text-muted tabular-nums">{answered} answered this session</span>
        </div>
        <ul className="space-y-2.5">
          {topics.map((t) => {
            const s = saved.stats[t.key];
            const acc = accuracy(s);
            const pct = acc === null ? 0 : Math.round(acc * 100);
            return (
              <li key={t.key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span>
                    <span className="odia font-medium">{t.or}</span> <span className="text-muted">· {t.en}</span>
                  </span>
                  <span className="tabular-nums text-ink shrink-0">
                    {acc === null ? "not tried" : `${pct}% (${s!.correct}/${s!.attempted})`}
                  </span>
                </div>
                <div
                  className="h-2 rounded-full bg-black/10 overflow-hidden"
                  role="progressbar"
                  aria-label={`${t.en} mastery`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                >
                  <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={resetProgress} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
          Reset my progress
        </button>
      </section>
      </>
      )}
    </div>
  );
}
