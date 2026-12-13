"use client";
import { useEffect, useState } from "react";
import { loadHistory, saveHistory, weekCounts, type VisitRecord } from "@/lib/visit/history";
import { tr } from "@/lib/visit/rules";
import { EN, type StringKey } from "@/lib/visit/strings.en";

export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Recent visits" panel for the /visit home screen. Reads localStorage only. */
export default function RecentVisits() {
  const [list, setList] = useState<VisitRecord[]>([]);
  useEffect(() => setList(loadHistory()), []);
  if (!list.length) return null;
  const c = weekCounts(list, localToday());

  function clearAll() {
    if (!window.confirm(`${tr("hist.confirm")}\n${EN["hist.confirm"]}`)) return;
    saveHistory([]);
    setList([]);
  }

  return (
    <section aria-labelledby="hist-h" className="space-y-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
      <h2 id="hist-h" className="text-lg font-semibold">
        <span className="odia">{tr("hist.title")}</span> <span className="text-muted text-base">· {EN["hist.title"]}</span>
      </h2>
      <p className="text-sm">
        <span className="odia">{tr("hist.week")}</span> · {EN["hist.week"]}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <p className="rounded-xl bg-red-700 px-3 py-2 text-white">
          <span className="block text-2xl font-bold tabular-nums">{c.red}</span>
          <span className="odia">{tr("hist.red")}</span> · {EN["hist.red"]}
        </p>
        <p className="rounded-xl bg-accent px-3 py-2 text-white">
          <span className="block text-2xl font-bold tabular-nums">{c.amber}</span>
          <span className="odia">{tr("hist.amber")}</span> · {EN["hist.amber"]}
        </p>
      </div>
      <ul className="divide-y divide-black/5 text-sm">
        {list.slice(0, 10).map((r, i) => (
          <li key={i} className="flex justify-between gap-2 py-1.5">
            <span>
              {r.date} · <span className="odia">{tr(`type.${r.visitType}` as StringKey)}</span>
            </span>
            <span className="font-semibold uppercase">{r.level}{r.flags.length ? ` · ${r.flags.length}` : ""}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">
        <span className="odia">{tr("hist.note")}</span> · {EN["hist.note"]}
      </p>
      <button
        type="button"
        onClick={clearAll}
        className="min-h-11 rounded-full border border-black/15 bg-white px-4 text-sm font-medium hover:border-red-700"
      >
        <span className="odia">{tr("hist.clear")}</span> · {EN["hist.clear"]}
      </button>
    </section>
  );
}
