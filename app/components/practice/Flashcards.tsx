"use client";
import { useEffect, useMemo, useState } from "react";
import ReportOdia from "@/components/ReportOdia";
import { answer, boxOf, mastered, MAX_BOX, nextCard, orderDeck, isCore, type Boxes } from "@/lib/practice/leitner";

type Entry = { term: string; en: string; def: string; confuse: string };
const KEY = "shikhya.flashcards.v1";

export default function Flashcards() {
  const [lex, setLex] = useState<Entry[] | null>(null);
  const [boxes, setBoxes] = useState<Boxes>({});
  const [cur, setCur] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [coreOnly, setCoreOnly] = useState(true);

  useEffect(() => {
    // The lexicon is only loaded when this tab opens (code-split).
    import("@/data/health_lexicon.json").then((m) => {
      const raw = (m.default ?? m) as Record<string, { en?: string; def?: string; confuse?: string }>;
      setLex(
        Object.entries(raw)
          .filter(([, v]) => v && typeof v.en === "string" && v.en.trim())
          .map(([term, v]) => ({ term, en: v.en!.trim(), def: v.def ?? "", confuse: v.confuse ?? "" })),
      );
    });
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (v && typeof v === "object") setBoxes(v);
    } catch {
      // ignore
    }
  }, []);

  const byTerm = useMemo(() => new Map((lex ?? []).map((e) => [e.term, e])), [lex]);
  const deck = useMemo(() => {
    const all = orderDeck(lex ?? []);
    return coreOnly ? all.filter((t) => isCore(byTerm.get(t)!.en)) : all;
  }, [lex, coreOnly, byTerm]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (deck.length && (!cur || !deck.includes(cur))) setCur(nextCard(deck, boxes));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck]);

  function rate(knew: boolean) {
    if (!cur) return;
    const b = answer(boxes, cur, knew);
    setBoxes(b);
    try {
      localStorage.setItem(KEY, JSON.stringify(b));
    } catch {
      // ignore
    }
    setFlipped(false);
    setCur(nextCard(deck, b, cur));
  }

  if (!lex) return <p className="rounded-2xl bg-white p-6 text-muted border border-black/5">Loading word cards…</p>;
  const card = cur ? byTerm.get(cur) : undefined;

  return (
    <section className="space-y-4" aria-label="Flashcards">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={coreOnly} onChange={(e) => setCoreOnly(e.target.checked)} />
          Core ASHA terms only ({orderDeck(lex).filter((t) => isCore(byTerm.get(t)!.en)).length} of {lex.length})
        </label>
        <span className="tabular-nums text-muted">
          {mastered(boxes, deck)}/{deck.length} known (box 3+)
        </span>
      </div>
      {card && (
        <article className="rounded-2xl bg-white border border-black/5 shadow-sm p-5 space-y-4">
          <p className="text-xs text-muted">
            Box {boxOf(boxes, card.term)} of {MAX_BOX}
          </p>
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            aria-pressed={flipped}
            aria-label={flipped ? `${card.term}: ${card.en}. Tap to flip back` : `${card.term}. Tap to show the meaning`}
            className="w-full min-h-48 rounded-2xl border-2 border-brand/30 bg-brand-soft/40 p-6 text-center hover:border-brand focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span lang="or" className="odia block text-3xl font-semibold text-ink">
              {card.term}
            </span>
            {flipped ? (
              <span className="mt-4 block space-y-2">
                <span lang="en" className="block text-2xl font-semibold text-brand">
                  {card.en}
                </span>
                {card.def && (
                  <span lang="or" className="odia block text-ink">
                    {card.def}
                  </span>
                )}
              </span>
            ) : (
              <span className="mt-4 block text-sm text-muted">
                Tap to flip · <span className="odia">ଅର୍ଥ ଦେଖିବାକୁ ଛୁଅଁନ୍ତୁ</span>
              </span>
            )}
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => rate(false)} className="min-h-12 rounded-full border border-rose-400 px-4 font-medium text-rose-800 hover:bg-rose-50">
              Still learning · <span className="odia">ଶିଖୁଛି</span>
            </button>
            <button type="button" onClick={() => rate(true)} className="min-h-12 rounded-full bg-brand px-4 font-medium text-white">
              Knew it · <span className="odia">ଜାଣିଥିଲି</span>
            </button>
          </div>
          <ReportOdia key={card.term} where="flashcard" itemId={card.term} odiaText={`${card.term} = ${card.en}: ${card.def}`} />
        </article>
      )}
    </section>
  );
}
