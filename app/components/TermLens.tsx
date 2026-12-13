"use client";
import { useEffect, useId, useRef, useState } from "react";
import ReportOdia from "@/components/ReportOdia";

/**
 * Term Lens UI: Odia science terms underlined in the text, a row of
 * "Odia → English" chips, and a small sheet with the English term, the Odia
 * definition and what the term is commonly confused with.
 * Terms come from GET /api/terms (the 787-term Adaption lexicon stays on the server).
 */
export type Term = { term: string; en: string; def: string; confuse: string; start?: number; end?: number };

const MAX_TEXT = 600;

/** Debounced lookup of Odia science terms in `text`. Keeps the last result while a new one loads. */
export function useTerms(text: string, enabled = true, delay = 300): { terms: Term[]; forText: string } {
  const [state, setState] = useState<{ terms: Term[]; forText: string }>({ terms: [], forText: "" });
  const clipped = text.slice(0, MAX_TEXT);
  const active = enabled && clipped.trim().length >= 3;

  useEffect(() => {
    if (!active) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/terms?text=${encodeURIComponent(clipped)}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.terms)) setState({ terms: data.terms as Term[], forText: clipped });
      } catch {
        // aborted or offline: keep the previous chips
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [clipped, active, delay]);

  return active ? state : { terms: [], forText: "" };
}

/** Splits the explanation into the definition line and the "often confused with" line. */
function splitDef(t: Term): { def: string; confuse: string } {
  const [first, ...rest] = t.def.split("\n").map((s) => s.trim()).filter(Boolean);
  if (t.confuse.trim()) return { def: t.def.trim(), confuse: t.confuse.trim() };
  return { def: first ?? "", confuse: rest.join(" ") };
}

function TermSheet({ term, onClose }: { term: Term; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const { def, confuse } = splitDef(term);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        // Keep focus inside the sheet: wrap from last to first control and back.
        const box = dialogRef.current;
        if (!box) return;
        const els = [...box.querySelectorAll<HTMLElement>("button, input, textarea, [href]")].filter((el) => !el.hasAttribute("disabled"));
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (!box.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="presentation">
      <div className="absolute inset-0 bg-ink/30" aria-hidden onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative m-0 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:m-4 sm:rounded-2xl"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Term Lens</p>
        <h2 id={titleId} lang="en" className="mt-1 text-3xl font-semibold leading-tight text-ink">
          {term.en}
        </h2>
        <p lang="or" className="odia mt-0.5 text-lg text-muted">{term.term}</p>
        {def && (
          <p lang="or" className="odia mt-3 leading-relaxed text-ink">
            {def}
          </p>
        )}
        {confuse && (
          <div className="mt-3 rounded-xl bg-paper p-3">
            <p className="text-sm font-semibold text-accent">Don&apos;t confuse with</p>
            <p lang="or" className="odia mt-1 text-sm leading-relaxed text-ink">
              {confuse}
            </p>
          </div>
        )}
        <div className="mt-3">
          <ReportOdia where="termlens" itemId={term.term} odiaText={`${term.term} = ${term.en}: ${def}`} />
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-muted">Lexicon generated with Adaption Invent</p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-full border border-brand/40 px-5 py-2 font-medium text-brand hover:bg-brand-soft"
          >
            Close <span className="sr-only">(Escape)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Owns the open/close state and returns focus to the control that opened the sheet. */
export function useTermSheet() {
  const [open, setOpen] = useState<Term | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const show = (t: Term, el: HTMLElement) => {
    opener.current = el;
    setOpen(t);
  };
  const close = () => {
    setOpen(null);
    const el = opener.current;
    if (el) requestAnimationFrame(() => el.focus());
  };
  const sheet = open ? <TermSheet term={open} onClose={close} /> : null;
  return { show, sheet };
}

type Seg = { text: string; term?: Term };

function segments(text: string, terms: Term[]): Seg[] {
  const spans = terms
    .filter(
      (t) =>
        typeof t.start === "number" &&
        typeof t.end === "number" &&
        t.start >= 0 &&
        t.end <= text.length &&
        text.slice(t.start, t.end) === t.term,
    )
    .sort((a, b) => a.start! - b.start!);
  const out: Seg[] = [];
  let pos = 0;
  for (const t of spans) {
    if (t.start! < pos) continue; // overlap: keep the earlier one
    if (t.start! > pos) out.push({ text: text.slice(pos, t.start) });
    out.push({ text: text.slice(t.start, t.end), term: t });
    pos = t.end!;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}

/** Renders text with detected terms as underlined buttons. */
export function TermText({
  text,
  terms,
  onOpen,
  className = "",
}: {
  text: string;
  terms: Term[];
  onOpen: (t: Term, el: HTMLElement) => void;
  className?: string;
}) {
  return (
    <p lang="or" className={className}>
      {segments(text, terms).map((s, i) =>
        s.term ? (
          <button
            key={i}
            type="button"
            onClick={(e) => onOpen(s.term!, e.currentTarget)}
            aria-label={`${s.text}: ${s.term.en}. Show meaning`}
            className="inline rounded-sm px-0.5 text-inherit underline decoration-brand decoration-2 underline-offset-4 hover:bg-brand-soft"
          >
            {s.text}
          </button>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </p>
  );
}

/** Compact row of "Odia → English" chips. */
export function TermChips({ terms, onOpen, label = "Term Lens" }: { terms: Term[]; onOpen: (t: Term, el: HTMLElement) => void; label?: string }) {
  if (terms.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand">{label}</p>
      <ul className="flex flex-wrap gap-2" aria-label={`${label}: ${terms.length} science term${terms.length === 1 ? "" : "s"}`}>
        {terms.map((t) => (
          <li key={t.term}>
            <button
              type="button"
              onClick={(e) => onOpen(t, e.currentTarget)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand/30 bg-brand-soft/60 px-3 py-1 text-sm text-ink hover:border-brand"
            >
              <span lang="or" className="odia">{t.term}</span>
              <span aria-hidden className="text-muted">→</span>
              <span lang="en" className="font-medium text-brand">{t.en}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Self-contained: fetch terms for `text`, underline them, show chips and the sheet. */
export function TermLensText({
  text,
  enabled = true,
  className = "",
  chips = true,
}: {
  text: string;
  enabled?: boolean;
  className?: string;
  chips?: boolean;
}) {
  const { terms, forText } = useTerms(text, enabled, 0);
  const { show, sheet } = useTermSheet();
  const fresh = forText === text.slice(0, MAX_TEXT) ? terms : [];
  return (
    <div className="space-y-3">
      <TermText text={text} terms={fresh} onOpen={show} className={className} />
      {chips && <TermChips terms={fresh} onOpen={show} />}
      {sheet}
    </div>
  );
}
