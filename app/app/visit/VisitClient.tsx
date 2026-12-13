"use client";
import { useEffect, useMemo, useState } from "react";
import { CHECKLISTS, evaluate, tr, type Answers, type Item, type Level, type VisitType } from "@/lib/visit/rules";
import { EN, type StringKey } from "@/lib/visit/strings.en";
import {
  addVisitEntry,
  clearVisitLog,
  loadVisitLog,
  removeVisitEntry,
  saveVisitLog,
  type VisitLogEntry,
} from "@/lib/visit/log";

/**
 * ASHA home-visit checklist. Everything is computed in the browser from fixed rules
 * (lib/visit/rules.ts); nothing is sent to the server and nothing is stored.
 */

const TYPES: VisitType[] = ["anc", "newborn", "child"];
const UNIT_KEY: Partial<Record<string, StringKey>> = { years: "ui.years", months: "ui.months", days: "ui.days" };

const LEVEL_STYLE: Record<Level, { box: string; icon: string; key: StringKey }> = {
  red: { box: "bg-red-700 text-white border-red-800", icon: "!", key: "ui.level.red" },
  amber: { box: "bg-accent text-white border-accent", icon: "!", key: "ui.level.amber" },
  green: { box: "bg-brand text-white border-brand", icon: "✓", key: "ui.level.green" },
};

function Bi({ k, className = "", enClass = "" }: { k: StringKey; className?: string; enClass?: string }) {
  return (
    <span className={className}>
      <span className="odia block">{tr(k)}</span>
      <span className={`block text-sm ${enClass || "text-muted"}`}>{EN[k]}</span>
    </span>
  );
}

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function buildMessage(t: VisitType, level: Level, flags: ReturnType<typeof evaluate>["flags"]): string {
  const k = (key: StringKey) => `${tr(key)} / ${EN[key]}`;
  const lines = [
    `ASHA ${k("ui.message")}`,
    `${k("ui.msg.visit")}: ${k(`type.${t}` as StringKey)}`,
    `${k("ui.msg.date")}: ${fmtDate(new Date())}`,
    `${k("ui.result")}: ${k(LEVEL_STYLE[level].key)}`,
  ];
  if (!flags.length) lines.push(k("ui.msg.none"));
  else {
    lines.push(`${k("ui.flags")}:`);
    flags.forEach((f, i) => {
      lines.push(`${i + 1}. [${f.level.toUpperCase()}] ${f.or} / ${f.en}`);
      lines.push(`   ${f.action_or}`);
      lines.push(`   ${f.action_en}`);
    });
  }
  return lines.join("\n");
}

export default function VisitClient() {
  const [type, setType] = useState<VisitType | null>(null);
  const [raw, setRaw] = useState<Record<string, string | boolean>>({});
  const [fahrenheit, setFahrenheit] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedVisit, setSavedVisit] = useState(false);
  const [visitLog, setVisitLog] = useState<VisitLogEntry[]>([]);
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);

  useEffect(() => {
    // Reading localStorage must wait for the client to avoid hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisitLog(loadVisitLog());
  }, []);

  const answers: Answers = useMemo(() => {
    if (!type) return {};
    const a: Answers = {};
    for (const it of CHECKLISTS[type]) {
      const v = raw[it.id];
      if (it.type === "yesno") {
        if (typeof v === "boolean") a[it.id] = v;
      } else if (typeof v === "string" && v.trim()) {
        let x = Number(v.replace(",", "."));
        if (it.id === "temp" && fahrenheit && Number.isFinite(x)) x = Math.round(((x - 32) * 5 * 100) / 9) / 100;
        a[it.id] = x;
      }
    }
    return a;
  }, [raw, type, fahrenheit]);

  const result = useMemo(() => (type ? evaluate(type, answers) : null), [type, answers]);
  const message = useMemo(
    () => (type && result ? buildMessage(type, result.level, result.flags) : ""),
    [type, result],
  );

  function choose(t: VisitType | null) {
    setType(t);
    setRaw({});
    setCopied(false);
    setSavedVisit(false);
    window.scrollTo({ top: 0 });
  }

  function set(id: string, v: string | boolean | undefined) {
    setCopied(false);
    setSavedVisit(false);
    setRaw((r) => {
      const next = { ...r };
      if (v === undefined) delete next[id];
      else next[id] = v;
      return next;
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      const el = document.getElementById("anc-msg") as HTMLTextAreaElement | null;
      el?.select();
    }
  }

  function saveSummary() {
    if (!type || !result) return;
    const next = addVisitEntry(visitLog, {
      visitType: type,
      level: result.level,
      flagCount: result.flags.length,
      message,
    });
    setVisitLog(next);
    saveVisitLog(next);
    setSavedVisit(true);
  }

  async function copyLogEntry(entry: VisitLogEntry) {
    try {
      await navigator.clipboard.writeText(entry.message);
      setCopiedLogId(entry.id);
    } catch {
      // Ignore clipboard failures on restricted browsers.
    }
  }

  function deleteLogEntry(id: string) {
    const next = removeVisitEntry(visitLog, id);
    setVisitLog(next);
    saveVisitLog(next);
  }

  function clearAllLogs() {
    setVisitLog([]);
    clearVisitLog();
  }

  if (!type || !result) {
    return (
      <div className="space-y-6">
        <header className="space-y-2">
          <p className="odia text-brand text-lg font-medium">{tr("ui.title")}</p>
          <h1 className="text-2xl sm:text-3xl font-semibold">ASHA {EN["ui.title"].toLowerCase()}</h1>
          <Bi k="ui.intro" className="text-ink" />
        </header>
        <h2 className="text-lg font-semibold">
          <span className="odia">{tr("ui.choose")}</span> <span className="text-muted text-base">· {EN["ui.choose"]}</span>
        </h2>
        <div className="grid gap-3">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => choose(t)}
              className="w-full min-h-24 text-left rounded-2xl bg-white border-2 border-black/10 hover:border-brand active:bg-brand-soft p-5 shadow-sm transition"
            >
              <span className="odia block text-2xl font-semibold text-ink">{tr(`type.${t}` as StringKey)}</span>
              <span className="block text-base font-medium text-ink">{EN[`type.${t}` as StringKey]}</span>
              <span className="block text-sm text-muted">
                <span className="odia">{tr(`type.${t}.sub` as StringKey)}</span> · {EN[`type.${t}.sub` as StringKey]}
              </span>
            </button>
          ))}
        </div>
        {visitLog.length > 0 && (
          <section aria-labelledby="recent-visits-h" className="space-y-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 id="recent-visits-h" className="text-base font-semibold">
                  <span className="odia">{tr("ui.recent_visits")}</span>{" "}
                  <span className="text-muted text-sm font-normal">· {EN["ui.recent_visits"]}</span>
                </h2>
                <p className="text-xs text-muted">
                  <span className="odia">{tr("ui.recent_visits_note")}</span> · {EN["ui.recent_visits_note"]}
                </p>
              </div>
              <button
                type="button"
                onClick={clearAllLogs}
                className="min-h-9 rounded-full border border-black/15 px-3 text-xs font-medium hover:border-brand"
              >
                <span className="odia">{tr("ui.clear_log")}</span> · {EN["ui.clear_log"]}
              </button>
            </div>
            <ul className="space-y-2">
              {visitLog.map((entry) => {
                const badge =
                  entry.level === "red"
                    ? "bg-red-700 text-white"
                    : entry.level === "amber"
                      ? "bg-accent text-white"
                      : "bg-brand text-white";
                return (
                  <li key={entry.id} className="rounded-xl border border-black/10 bg-paper/60 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${badge}`}>
                          {entry.level}
                        </span>
                        <span className="odia text-sm font-semibold">{tr(`type.${entry.visitType}` as StringKey)}</span>
                        <span className="text-xs text-muted">
                          {new Date(entry.timestamp).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {entry.flagCount > 0 ? ` · ${entry.flagCount} sign${entry.flagCount > 1 ? "s" : ""}` : ""}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteLogEntry(entry.id)}
                        className="text-xs text-muted hover:text-ink underline"
                      >
                        {EN["ui.remove"]}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => copyLogEntry(entry)}
                        className="min-h-9 rounded-lg border border-brand bg-white px-3 text-xs font-semibold text-brand hover:bg-brand-soft"
                      >
                        {copiedLogId === entry.id ? EN["ui.copied"] : EN["ui.copy"]}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(entry.message)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-9 inline-flex items-center rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:opacity-90"
                      >
                        {EN["ui.whatsapp"]}
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <Footer />
      </div>
    );
  }

  const style = LEVEL_STYLE[result.level];
  const waHref = `https://wa.me/?text=${encodeURIComponent(message)}`;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="odia text-2xl font-semibold leading-snug">{tr(`type.${type}` as StringKey)}</h1>
          <p className="text-muted">{EN[`type.${type}` as StringKey]}</p>
        </div>
        <button
          type="button"
          onClick={() => choose(null)}
          className="shrink-0 min-h-11 rounded-full border border-black/15 bg-white px-4 text-sm font-medium hover:border-brand"
        >
          {EN["ui.change"]}
        </button>
      </div>

      {/* Live result banner: label text, not colour alone. */}
      <div
        role="status"
        aria-live="polite"
        className={`sticky top-16 z-[5] rounded-2xl border-2 px-4 py-3 shadow-md flex flex-wrap items-center justify-between gap-3 ${style.box}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/20 text-2xl font-bold">
            {style.icon}
          </span>
          <span className="min-w-0">
            <span className="odia block text-lg font-semibold leading-snug">{tr(style.key)}</span>
            <span className="block text-sm font-medium">
              {EN[style.key]}
              {result.flags.length > 0 && ` · ${result.flags.length} sign${result.flags.length > 1 ? "s" : ""}`}
            </span>
          </span>
        </div>
        {result.level === "red" && (
          <a
            href="tel:108"
            className="shrink-0 min-h-11 inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-bold text-red-800 shadow-sm hover:bg-red-50"
          >
            <span className="odia">{tr("ui.call_108")}</span> · {EN["ui.call_108"]}
          </a>
        )}
      </div>

      <p className="text-sm text-ink rounded-xl bg-brand-soft px-4 py-3">
        <span className="odia block">{tr("ui.privacy")}</span>
        <span className="block text-muted">{EN["ui.privacy"]}</span>
      </p>

      <ul className="space-y-2">
        {CHECKLISTS[type].map((it) => (
          <li key={it.id}>
            <Row
              item={it}
              value={raw[it.id]}
              onChange={(v) => set(it.id, v)}
              flagged={result.flags.some((f) => f.itemId === it.id || (it.id.startsWith("bp_") && f.itemId === "bp"))}
              fahrenheit={fahrenheit}
              onUnit={setFahrenheit}
              hint={
                type === "child" && it.id === "breaths" && raw.breaths && !raw.age_months ? "ui.unknown_age" : undefined
              }
            />
          </li>
        ))}
      </ul>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setRaw({})}
          className="min-h-11 rounded-full border border-black/15 bg-white px-4 text-sm font-medium hover:border-brand"
        >
          <span className="odia">{tr("ui.clear")}</span> · {EN["ui.clear"]}
        </button>
      </div>

      <section aria-labelledby="flags-h" className="space-y-3">
        <h2 id="flags-h" className="text-lg font-semibold">
          <span className="odia">{tr("ui.flags")}</span> <span className="text-muted text-base">· {EN["ui.flags"]}</span>
        </h2>
        {result.flags.length === 0 ? (
          <div className="rounded-2xl border border-black/5 bg-white p-4">
            <p className="odia">{result.advice_or}</p>
            <p className="text-sm text-muted">{result.advice_en}</p>
          </div>
        ) : (
          <ol className="space-y-3">
            {result.flags.map((f) => (
              <li
                key={f.itemId}
                className={`rounded-2xl border-l-8 bg-white p-4 shadow-sm ${f.level === "red" ? "border-red-700" : "border-accent"}`}
              >
                <p
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white ${
                    f.level === "red" ? "bg-red-700" : "bg-accent"
                  }`}
                >
                  {f.level === "red" ? "Red · refer now" : "Amber · ANM review"}
                </p>
                <p className="odia mt-1 text-lg font-semibold leading-snug">{f.or}</p>
                <p className="text-sm text-muted">{f.en}</p>
                <div className="mt-2 rounded-xl bg-paper px-3 py-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    <span className="odia normal-case">{tr("ui.action")}</span> · {EN["ui.action"]}
                  </p>
                  <p className="odia font-medium">{f.action_or}</p>
                  <p className="text-sm text-ink">{f.action_en}</p>
                </div>
                <p className="mt-2 text-xs text-muted">
                  {EN["ui.source"]}: {f.source}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="msg-h" className="space-y-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
        <h2 id="msg-h" className="text-lg font-semibold">
          <span className="odia">{tr("ui.message")}</span> <span className="text-muted text-base">· {EN["ui.message"]}</span>
        </h2>
        <textarea
          id="anc-msg"
          readOnly
          value={message}
          rows={Math.min(14, message.split("\n").length + 1)}
          aria-label={EN["ui.message"]}
          className="odia w-full rounded-xl border border-black/10 bg-paper p-3 text-sm leading-relaxed"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={copy}
            className="min-h-12 rounded-xl border-2 border-brand bg-white px-3 font-semibold text-brand hover:bg-brand-soft"
          >
            <span className="odia">{copied ? tr("ui.copied") : tr("ui.copy")}</span> ·{" "}
            {copied ? EN["ui.copied"] : EN["ui.copy"]}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-12 grid place-items-center rounded-xl bg-brand px-3 text-center font-semibold text-white hover:opacity-90"
          >
            {EN["ui.whatsapp"]}
          </a>
          <button
            type="button"
            onClick={saveSummary}
            className="min-h-12 rounded-xl border border-black/20 bg-paper px-3 font-semibold text-ink hover:border-brand"
          >
            <span className="odia">{savedVisit ? tr("ui.saved") : tr("ui.save_visit")}</span> ·{" "}
            {savedVisit ? EN["ui.saved"] : EN["ui.save_visit"]}
          </button>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function Row({
  item,
  value,
  onChange,
  flagged,
  fahrenheit,
  onUnit,
  hint,
}: {
  item: Item;
  value: string | boolean | undefined;
  onChange: (v: string | boolean | undefined) => void;
  flagged: boolean;
  fahrenheit: boolean;
  onUnit: (f: boolean) => void;
  hint?: StringKey;
}) {
  const labelId = `lbl-${item.id}`;
  const ring = flagged ? "border-accent ring-2 ring-accent/30" : "border-black/5";
  const label = (
    <span id={labelId} className="min-w-0">
      <span className="odia block font-medium leading-snug">{item.or}</span>
      <span className="block text-sm text-muted">{item.en}</span>
    </span>
  );

  if (item.type === "yesno") {
    const btn = (v: boolean, k: StringKey) => {
      const on = value === v;
      const danger = (item.flagOn === "yes") === v;
      return (
        <button
          type="button"
          aria-pressed={on}
          onClick={() => onChange(on ? undefined : v)}
          className={`min-h-12 min-w-16 rounded-xl border-2 px-3 font-semibold transition ${
            on
              ? danger
                ? "bg-accent border-accent text-white"
                : "bg-brand border-brand text-white"
              : "bg-white border-black/15 text-ink"
          }`}
        >
          <span className="odia block leading-tight">{tr(k)}</span>
          <span className="block text-xs leading-tight">{EN[k]}</span>
        </button>
      );
    };
    return (
      <div role="group" aria-labelledby={labelId} className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-3 ${ring}`}>
        {label}
        <span className="flex shrink-0 gap-2">
          {btn(true, "ui.yes")}
          {btn(false, "ui.no")}
        </span>
      </div>
    );
  }

  const isTemp = item.id === "temp";
  const unitKey = UNIT_KEY[item.unit];
  return (
    <div className={`rounded-2xl border bg-white p-3 space-y-2 ${ring}`}>
      <label htmlFor={`in-${item.id}`} className="block">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={`in-${item.id}`}
          type="number"
          inputMode="decimal"
          min={isTemp && fahrenheit ? 86 : item.min}
          max={isTemp && fahrenheit ? 113 : item.max}
          step={item.step}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? undefined : e.target.value)}
          className="h-12 w-32 rounded-xl border-2 border-black/15 bg-white px-3 text-lg tabular-nums focus:border-brand"
        />
        {isTemp ? (
          <span role="group" aria-label="Temperature unit" className="flex gap-1">
            {[false, true].map((f) => (
              <button
                key={String(f)}
                type="button"
                aria-pressed={fahrenheit === f}
                onClick={() => onUnit(f)}
                className={`h-12 min-w-12 rounded-xl border-2 px-2 font-semibold ${
                  fahrenheit === f ? "bg-brand border-brand text-white" : "bg-white border-black/15"
                }`}
              >
                {f ? "°F" : "°C"}
              </button>
            ))}
          </span>
        ) : (
          <span className="text-base text-ink">
            {unitKey ? (
              <>
                <span className="odia">{tr(unitKey)}</span> <span className="text-sm text-muted">({EN[unitKey]})</span>
              </>
            ) : (
              item.unit
            )}
          </span>
        )}
      </div>
      {hint && (
        <p className="text-sm text-accent">
          <span className="odia">{tr(hint)}</span> · {EN[hint]}
        </p>
      )}
    </div>
  );
}

function Footer() {
  return (
    <p className="border-t border-black/10 pt-4 text-sm text-ink">
      <span className="odia block">{tr("ui.disclaimer")}</span>
      <span className="block text-muted">{EN["ui.disclaimer"]}</span>
    </p>
  );
}
