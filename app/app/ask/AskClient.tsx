"use client";
import { useEffect, useRef, useState } from "react";
import PruneChip from "@/components/PruneChip";
import Markdown from "@/components/Markdown";
import { SAMPLE_DOUBTS } from "@/lib/samples";
import ReferralBanner from "@/components/ReferralBanner";
import ListenButton from "@/components/ListenButton";
import MicButton from "@/components/MicButton";
import SectionHeading from "@/components/ui/SectionHeading";
import { TermChips, TermLensText, useTermSheet, useTerms, type Term } from "@/components/TermLens";

type Mode = { grounded: boolean; termLens: boolean };

type Answer = Mode & {
  loading: boolean;
  answer?: string;
  prune?: unknown;
  mock?: boolean;
  fixed?: boolean;
  contextUsed?: number;
  groundingAvailable?: boolean;
  terms?: Term[];
  danger?: Danger;
  error?: string;
};

type Danger = { danger: boolean; signs: { key: string; en: string; or: string }[] };

type Turn = { id: number; question: string; compare: boolean; termLens: boolean; answers: Answer[] };

// Compare runs the plain model against the full Shikhya stack.
const PLAIN: Mode = { grounded: false, termLens: false };
const SHIKHYA: Mode = { grounded: true, termLens: true };
const isShikhya = (m: Mode) => m.grounded || m.termLens;

const MAX_LEN = 1000;

async function fetchAnswer(question: string, mode: Mode): Promise<Omit<Answer, "loading">> {
  const { grounded, termLens } = mode;
  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, grounded, termLens }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ...mode, error: data?.error || "Something went wrong", danger: data?.danger };
    return {
      ...mode,
      answer: String(data.answer ?? ""),
      prune: data.prune,
      mock: Boolean(data.mock),
      fixed: Boolean(data.fixed),
      contextUsed: typeof data.contextUsed === "number" ? data.contextUsed : 0,
      groundingAvailable: Boolean(data.groundingAvailable),
      terms: Array.isArray(data.terms) ? (data.terms as Term[]) : [],
      danger: data.danger,
    };
  } catch {
    return { ...mode, error: "Network error. Please try again." };
  }
}

function AnswerCard({ a, labelled }: { a: Answer; labelled: boolean }) {
  return (
    <div
      className={
        labelled
          ? `space-y-3 rounded-xl border p-4 ${isShikhya(a) ? "border-brand/30 bg-brand-soft/40" : "border-black/10 bg-paper/60"}`
          : "space-y-3"
      }
    >
      {labelled && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className={`text-sm font-semibold ${isShikhya(a) ? "text-brand" : "text-ink"}`}>
            {isShikhya(a) ? "Shikhya (Term Lens + ASHA notes)" : "Plain (no notes, no term hints)"}
          </p>
        </div>
      )}
      {a.loading && <p className="text-sm text-muted animate-pulse">Thinking in Odia…</p>}
      {a.error && <p className="text-sm text-rose-600">{a.error}</p>}
      {a.answer !== undefined && (
        <>
          <AnswerText text={a.answer} />
          {/* Fixed referral steps are Odia, blank line, then English: read the Odia block aloud. */}
          <ListenButton text={a.fixed ? a.answer.split("\n\n")[0] : a.answer} lang="or" />
          {a.fixed && (
            <p className="text-xs font-semibold text-muted">
              Danger sign found, so the AI is not used: these are fixed NHM referral steps. ବିପଦ ସଙ୍କେତ ମିଳିଲା, ତେଣୁ AI ବ୍ୟବହାର ହୋଇନାହିଁ।
            </p>
          )}
          {!a.fixed && a.grounded && (
            <p className="text-xs text-muted">
              {a.groundingAvailable
                ? `Used ${a.contextUsed ?? 0} Adaption ASHA note${a.contextUsed === 1 ? "" : "s"} as context`
                : "Adaption ASHA notes not loaded yet, so this answer is ungrounded"}
            </p>
          )}
          {!a.fixed && a.termLens && (
            <p className="text-xs text-muted">
              {a.terms && a.terms.length > 0
                ? `Term Lens sent ${a.terms.length} Odia→English term hint${a.terms.length === 1 ? "" : "s"}`
                : "Term Lens found no lexicon terms in this question"}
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
  const [termLens, setTermLens] = useState(true);
  const live = useTerms(text, termLens);
  const { show: showTerm, sheet: termSheet } = useTermSheet();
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
    const modes: Mode[] = compare ? [PLAIN, SHIKHYA] : [{ grounded, termLens }];
    const lens = modes.some((m) => m.termLens);
    setTurns((t) => [{ id, question: q, compare, termLens: lens, answers: modes.map((m) => ({ ...m, loading: true })) }, ...t]);
    modes.forEach((m, i) => fetchAnswer(q, m).then((a) => update(id, i, a)));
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
      <SectionHeading
        level={1}
        eyebrow={<>Doubt desk · <span className="odia normal-case tracking-normal">ସନ୍ଦେହ</span></>}
        title="Ask a doubt"
        description={
          <>
            <p className="odia text-ink">ଓଡ଼ିଆରେ ଆପଣଙ୍କ ସନ୍ଦେହ ଲେଖନ୍ତୁ</p>
            <p className="mt-1 text-sm">
              A doubt desk for ASHAs: simple Odia answers. It never diagnoses or prescribes. If your question mentions a danger
              sign, a fixed keyword check shows a red &ldquo;Refer now / call 108&rdquo; banner and fixed NHM steps; the AI is not used.
            </p>
          </>
        }
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(text, false);
        }}
        className="rounded-2xl bg-white border border-line shadow-card p-4 sm:p-5 space-y-4"
      >
        <label htmlFor="q" className="sr-only">Your question</label>
        <textarea
          id="q"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
          maxLength={MAX_LEN}
          rows={4}
          autoFocus={!initialQuestion}
          placeholder="ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଏଠାରେ ଲେଖନ୍ତୁ… (e.g. ନବଜାତ ଶିଶୁକୁ କିପରି ଗରମ ରଖିବା?)"
          className="odia w-full resize-y rounded-xl border border-black/10 bg-paper/50 p-4 text-lg outline-none focus:border-brand focus:bg-white"
        />
        <MicButton onTranscript={(t) => setText((x) => (x.trim() ? `${x.trimEnd()} ${t}` : t).slice(0, MAX_LEN))} />
        <div aria-live="polite">
          <TermChips terms={live.terms} onOpen={showTerm} label="Term Lens · health terms found" />
        </div>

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

        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle
            label="Grounded with Adaption ASHA notes"
            hint="Retrieves Adaption-generated Odia ASHA notes as context"
            on={grounded}
            onChange={setGrounded}
          />
          <Toggle
            label="Term Lens"
            hint="Sends Odia→English health term hints from the Adaption lexicon"
            on={termLens}
            onChange={setTermLens}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="mr-auto text-xs text-muted tabular-nums">{text.length}/{MAX_LEN}</span>
          <button
            type="button"
            onClick={() => run(text, true)}
            disabled={!canSend}
            className="min-h-11 rounded-full border border-brand/40 bg-white px-5 py-2 font-medium text-brand hover:bg-brand-soft disabled:opacity-40"
            title="Ask both ways: the plain model, and Shikhya with Term Lens and Adaption ASHA notes"
          >
            Compare Plain vs Shikhya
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
            <div className="flex gap-2 text-sm text-muted">
              <span className="font-semibold text-ink">Q:</span>
              <div className="min-w-0 flex-1">
                <TermLensText text={t.question} enabled={t.termLens} className="odia" />
              </div>
            </div>
            {(() => {
              const d = t.answers.find((a) => a.danger)?.danger;
              return d?.danger ? <ReferralBanner signs={d.signs} /> : null;
            })()}
            {t.compare ? (
              <div className="grid gap-3 md:grid-cols-2">
                {t.answers.map((a) => (
                  <AnswerCard key={isShikhya(a) ? "shikhya" : "plain"} a={a} labelled />
                ))}
              </div>
            ) : (
              <AnswerCard a={t.answers[0]} labelled={false} />
            )}
          </li>
        ))}
      </ul>
      {termSheet}
    </div>
  );
}

function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-paper/70 px-3 py-2.5">
      <span className="text-sm">
        <span className="font-medium">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-brand" : "bg-black/20"}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`} />
      </button>
    </div>
  );
}

/** The model is told to open with a referral line on danger signs; render that line in red. */
function AnswerText({ text }: { text: string }) {
  const [first, ...rest] = text.split("\n");
  const isReferral = /108/.test(first) && /(ରେଫର|refer)/i.test(first);
  if (!isReferral) return <Markdown text={text} className="odia text-base leading-relaxed" />;
  return (
    <>
      <p className="odia font-semibold text-red-800">{first.replace(/[*#]/g, "").trim()}</p>
      <Markdown text={rest.join("\n")} className="odia text-base leading-relaxed" />
    </>
  );
}
