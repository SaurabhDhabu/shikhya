"use client";
import { useMemo, useState } from "react";
import { CHECKLISTS, evaluate, tr, type Answers, type Item, type Level, type VisitType } from "@/lib/visit/rules";
import { EN, type StringKey } from "@/lib/visit/strings.en";
import PregnancyCalc from "@/components/visit/PregnancyCalc";
import VaccineChecker from "@/components/visit/VaccineChecker";
import RecentVisits, { localToday } from "@/components/visit/RecentVisits";
import { addRecord, loadHistory, saveHistory } from "@/lib/visit/history";
import VoiceVisit from "@/components/visit/VoiceVisit";
import ReferralSlip from "@/components/visit/ReferralSlip";
import ListenButton from "@/components/ListenButton";
import type { VoiceAnswers } from "@/lib/visit/voice";

/**
 * ASHA home-visit checklist. Everything is computed in the browser from fixed rules
 * (lib/visit/rules.ts); nothing is sent to the server and nothing is stored.
 */

const TYPES: VisitType[] = ["anc", "pnc", "newborn", "child"];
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
  const [vaccines, setVaccines] = useState(false);
  const [saved, setSaved] = useState(false);
  // Items filled from speech that the ASHA has not touched yet ("Check these").
  const [auto, setAuto] = useState<Set<string>>(new Set());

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
    setAuto(new Set());
    setCopied(false);
    setSaved(false);
    window.scrollTo({ top: 0 });
  }

  function saveVisit() {
    if (!type || !result) return;
    saveHistory(
      addRecord(loadHistory(), { date: localToday(), visitType: type, level: result.level, flags: result.flags.map((f) => f.itemId) }),
    );
    setSaved(true);
  }

  function set(id: string, v: string | boolean | undefined) {
    setCopied(false);
    setSaved(false);
    // Touching a voice-filled item confirms (or corrects) it.
    setAuto((s) => {
      if (!s.has(id)) return s;
      const next = new Set(s);
      next.delete(id);
      return next;
    });
    setRaw((r) => {
      const next = { ...r };
      if (v === undefined) delete next[id];
      else next[id] = v;
      return next;
    });
  }

  /** Voice answers fill the form only; nothing is submitted. Temperatures from speech are in °C. */
  function fillFromVoice(a: VoiceAnswers, filled: string[]) {
    setCopied(false);
    setSaved(false);
    if ("temp" in a) setFahrenheit(false);
    setRaw((r) => {
      const next = { ...r };
      for (const id of filled) next[id] = typeof a[id] === "number" ? String(a[id]) : (a[id] as boolean);
      return next;
    });
    setAuto((s) => new Set([...s, ...filled]));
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

  if (vaccines) {
    return (
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="odia text-2xl font-semibold leading-snug">{tr("type.vaccines")}</h1>
            <p className="text-muted">{EN["type.vaccines"]}</p>
          </div>
          <button
            type="button"
            onClick={() => setVaccines(false)}
            className="shrink-0 min-h-11 rounded-full border border-black/15 bg-white px-4 text-sm font-medium hover:border-brand"
          >
            {EN["ui.change"]}
          </button>
        </div>
        <VaccineChecker />
        <Footer />
      </div>
    );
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
          <button
            type="button"
            onClick={() => {
              setVaccines(true);
              window.scrollTo({ top: 0 });
            }}
            className="w-full min-h-24 text-left rounded-2xl bg-white border-2 border-black/10 hover:border-brand active:bg-brand-soft p-5 shadow-sm transition"
          >
            <span className="odia block text-2xl font-semibold text-ink">{tr("type.vaccines")}</span>
            <span className="block text-base font-medium text-ink">{EN["type.vaccines"]}</span>
            <span className="block text-sm text-muted">
              <span className="odia">{tr("type.vaccines.sub")}</span> · {EN["type.vaccines.sub"]}
            </span>
          </button>
        </div>
        <RecentVisits />
        <Footer />
      </div>
    );
  }

  const style = LEVEL_STYLE[result.level];
  const listenText =
    result.level === "green"
      ? ""
      : [tr(style.key), ...result.flags.map((f) => f.or), tr(result.level === "red" ? "action.red" : "action.amber")].join("। ");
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
        className={`sticky top-16 z-[5] rounded-2xl border-2 px-4 py-3 shadow-md space-y-3 ${style.box}`}
      >
        <div className="flex items-center gap-3">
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
          {listenText && (
            <ListenButton text={listenText} lang="or" label={`${tr("ui.listen")} · ${EN["ui.listen"]}`} className="ml-auto shrink-0" />
          )}
        </div>
        {result.level === "red" && (
          <a
            href="tel:108"
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-center text-xl font-bold text-red-800 shadow hover:bg-red-50"
          >
            <span aria-hidden>☎</span>
            <span>
              {EN["ui.call108"]} · <span className="odia">{tr("ui.call108")}</span>
            </span>
          </a>
        )}
      </div>

      <p className="text-sm text-ink rounded-xl bg-brand-soft px-4 py-3">
        <span className="odia block">{tr("ui.privacy")}</span>
        <span className="block text-muted">{EN["ui.privacy"]}</span>
      </p>

      <VoiceVisit type={type} onFill={fillFromVoice} filledCount={auto.size} />

      {type === "anc" && <PregnancyCalc />}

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
              auto={auto.has(it.id)}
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
          onClick={() => {
            setRaw({});
            setAuto(new Set());
          }}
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

      <ReferralSlip type={type} level={result.level} flags={result.flags} />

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
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-14 w-full items-center justify-center rounded-xl bg-[#128C7E] px-4 text-center text-lg font-bold text-white shadow hover:opacity-90"
        >
          <span>
            <span className="odia">{tr("ui.whatsapp")}</span> · {EN["ui.whatsapp"]}
          </span>
        </a>
        <div>
          <button
            type="button"
            onClick={copy}
            className="min-h-12 w-full rounded-xl border-2 border-brand bg-white px-3 font-semibold text-brand hover:bg-brand-soft"
          >
            <span className="odia">{copied ? tr("ui.copied") : tr("ui.copy")}</span> ·{" "}
            {copied ? EN["ui.copied"] : EN["ui.copy"]}
          </button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
        <button
          type="button"
          onClick={saveVisit}
          disabled={saved}
          className="min-h-12 w-full rounded-xl border-2 border-brand bg-white px-3 font-semibold text-brand hover:bg-brand-soft disabled:opacity-70"
        >
          <span className="odia">{saved ? tr("hist.saved") : tr("hist.save")}</span> · {saved ? EN["hist.saved"] : EN["hist.save"]}
        </button>
        <p className="text-xs text-muted">
          <span className="odia">{tr("hist.note")}</span> · {EN["hist.note"]}
        </p>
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
  auto = false,
}: {
  item: Item;
  value: string | boolean | undefined;
  onChange: (v: string | boolean | undefined) => void;
  flagged: boolean;
  fahrenheit: boolean;
  onUnit: (f: boolean) => void;
  hint?: StringKey;
  auto?: boolean;
}) {
  const labelId = `lbl-${item.id}`;
  const ring = auto
    ? "border-sky-600 border-dashed border-2 bg-sky-50/40 ring-2 ring-sky-600/20"
    : flagged
      ? "border-accent ring-2 ring-accent/30"
      : "border-black/5";
  const label = (
    <span id={labelId} className="min-w-0">
      {auto && (
        <span className="mb-1 inline-block rounded-full bg-sky-700 px-2 py-0.5 text-xs font-bold text-white">
          <span className="odia">{tr("voice.badge")}</span> · {EN["voice.badge"]} · <span className="odia">{tr("voice.check")}</span>
        </span>
      )}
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
