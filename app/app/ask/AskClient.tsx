"use client";
import { useEffect, useRef, useState } from "react";
import PruneChip from "@/components/PruneChip";
import Markdown from "@/components/Markdown";
import { SAMPLE_DOUBTS } from "@/lib/samples";

type Answer = {
  grounded: boolean;
  loading: boolean;
  answer?: string;
  prune?: unknown;
  mock?: boolean;
  contextUsed?: number;
  groundingAvailable?: boolean;
  error?: string;
};

type Turn = { id: number; question: string; compare: boolean; answers: Answer[] };

const MAX_LEN = 1000;

async function fetchAnswer(question: string, grounded: boolean): Promise<Omit<Answer, "loading">> {
  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, grounded }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { grounded, error: data?.error || "Something went wrong" };
    return {
      grounded,
      answer: String(data.answer ?? ""),
      prune: data.prune,
      mock: Boolean(data.mock),
      contextUsed: typeof data.contextUsed === "number" ? data.contextUsed : 0,
      groundingAvailable: Boolean(data.groundingAvailable),
    };
  } catch {
    return { grounded, error: "Network error. Please try again." };
  }
}

function AnswerCard({ a, labelled }: { a: Answer; labelled: boolean }) {
  return (
    <div
      className={
        labelled
          ? `space-y-3 rounded-xl border p-4 ${a.grounded ? "border-brand/30 bg-brand-soft/40" : "border-black/10 bg-paper/60"}`
          : "space-y-3"
      }
    >
      {labelled && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className={`text-sm font-semibold ${a.grounded ? "text-brand" : "text-ink"}`}>
            {a.grounded ? "Grounded with Adaption Odia notes" : "Base model (no notes)"}
          </p>
        </div>
      )}
      {a.loading && <p className="text-sm text-muted animate-pulse">Thinking in Odia…</p>}
      {a.error && <p className="text-sm text-rose-600">{a.error}</p>}
      {a.answer !== undefined && (
        <>
          <Markdown text={a.answer} className="odia text-base leading-relaxed" />
          {a.grounded && (
            <p className="text-xs text-muted">
              {a.groundingAvailable
                ? `Used ${a.contextUsed ?? 0} Adaption Odia note${a.contextUsed === 1 ? "" : "s"} as context`
                : "Adaption Odia notes not loaded on this server, so this answer is ungrounded"}
            </p>
          )}
          <PruneChip prune={a.prune} mock={a.mock} />
        </>
      )}
    </div>
  );
}

export default function AskClient({ initialQuestion = "", autoCompare = false }: { initialQuestion?: string; autoCompare?: boolean }) {
  const [text, setText] = useState(initialQuestion.slice(0, MAX_LEN));
  const [grounded, setGrounded] = useState(true);
  const [turns, setTurns] = useState<Turn[]>([]);
  const nextId = useRef(1);
  const autoRan = useRef(false);

  function update(id: number, idx: number, a: Omit<Answer, "loading">) {
    setTurns((ts) =>
      ts.map((t) => (t.id === id ? { ...t, answers: t.answers.map((x, i) => (i === idx ? { ...a, loading: false } : x)) } : t)),
    );
  }

  function run(question: string, compare: boolean) {
    const q = question.trim();
    if (q.length < 2) return;
    const id = nextId.current++;
    const modes = compare ? [false, true] : [grounded];
    setTurns((t) => [{ id, question: q, compare, answers: modes.map((g) => ({ grounded: g, loading: true })) }, ...t]);
    modes.forEach((g, i) => fetchAnswer(q, g).then((a) => update(id, i, a)));
  }

  useEffect(() => {
    if (autoRan.current || !autoCompare || initialQuestion.trim().length < 2) return;
    autoRan.current = true;
    run(initialQuestion, true);
    // run once on mount from the ?q=&compare=1 link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const busy = turns.some((t) => t.answers.some((a) => a.loading));
  const canSend = text.trim().length >= 2;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ask a doubt</h1>
        <p className="odia text-muted">ଓଡ଼ିଆରେ ଆପଣଙ୍କ ସନ୍ଦେହ ଲେଖନ୍ତୁ</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(text, false);
        }}
        className="rounded-2xl bg-white border border-black/5 shadow-sm p-4 sm:p-5 space-y-4"
      >
        <label htmlFor="q" className="sr-only">Your question</label>
        <textarea
          id="q"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
          maxLength={MAX_LEN}
          rows={4}
          autoFocus={!initialQuestion}
          placeholder="ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଏଠାରେ ଲେଖନ୍ତୁ… (e.g. ପ୍ରକାଶ ସଂଶ୍ଳେଷଣ କ'ଣ?)"
          className="odia w-full resize-y rounded-xl border border-black/10 bg-paper/50 p-4 text-lg outline-none focus:border-brand focus:bg-white"
        />

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Try a sample · ନମୁନା</p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_DOUBTS.map((s) => (
              <button
                key={s.odia}
                type="button"
                onClick={() => setText(s.odia)}
                title={s.en}
                className="odia min-h-10 rounded-full border border-brand/25 bg-brand-soft/60 px-3.5 py-1.5 text-sm text-ink hover:border-brand/60"
              >
                {s.odia}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer select-none items-center justify-between gap-3 rounded-xl bg-paper/70 px-3 py-2.5">
          <span className="text-sm">
            <span className="font-medium">Grounded with Adaption Odia notes</span>
            <span className="block text-xs text-muted">Retrieves Adaption-invented Odia explanations as context</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={grounded}
            aria-label="Grounded with Adaption Odia notes"
            onClick={() => setGrounded((v) => !v)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${grounded ? "bg-brand" : "bg-black/20"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${grounded ? "left-6" : "left-1"}`} />
          </button>
        </label>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="mr-auto text-xs text-muted tabular-nums">{text.length}/{MAX_LEN}</span>
          <button
            type="button"
            onClick={() => run(text, true)}
            disabled={!canSend}
            className="min-h-11 rounded-full border border-brand/40 bg-white px-5 py-2 font-medium text-brand hover:bg-brand-soft disabled:opacity-40"
            title="Ask both ways: base model and grounded with Adaption notes"
          >
            Compare base vs grounded
          </button>
          <button
            type="submit"
            disabled={!canSend}
            className="min-h-11 rounded-full bg-brand px-6 py-2 font-medium text-white disabled:opacity-40"
          >
            Ask <span className="odia">· ପଚାରନ୍ତୁ</span>
          </button>
        </div>
        {busy && <p className="sr-only" role="status">Waiting for the answer</p>}
      </form>

      <ul className="space-y-4">
        {turns.map((t) => (
          <li key={t.id} className="rounded-2xl bg-white border border-black/5 shadow-sm p-4 sm:p-5 space-y-3">
            <p className="odia text-sm text-muted">
              <span className="font-semibold text-ink">Q:</span> {t.question}
            </p>
            {t.compare ? (
              <div className="grid gap-3 md:grid-cols-2">
                {t.answers.map((a) => (
                  <AnswerCard key={String(a.grounded)} a={a} labelled />
                ))}
              </div>
            ) : (
              <AnswerCard a={t.answers[0]} labelled={false} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
