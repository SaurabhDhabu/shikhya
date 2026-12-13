"use client";
import { useState } from "react";
import { pregnancyInfo } from "@/lib/visit/pregnancy";
import { tr } from "@/lib/visit/rules";
import { EN, type StringKey } from "@/lib/visit/strings.en";

/** Optional LMP → EDD / weeks / next ANC contact. Pure arithmetic in the browser; nothing stored. */
function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fmt(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function Bi({ k, className = "" }: { k: StringKey; className?: string }) {
  return (
    <span className={className}>
      <span className="odia block">{tr(k)}</span>
      <span className="block text-sm text-muted">{EN[k]}</span>
    </span>
  );
}

export default function PregnancyCalc() {
  const [lmp, setLmp] = useState("");
  const today = localToday();
  const info = lmp ? pregnancyInfo(lmp, today) : null;

  return (
    <section aria-labelledby="pg-h" className="space-y-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
      <h2 id="pg-h" className="text-lg font-semibold">
        <span className="odia">{tr("pg.title")}</span> <span className="text-muted text-base">· {EN["pg.title"]}</span>
      </h2>
      <label htmlFor="pg-lmp" className="block">
        <Bi k="pg.lmp" className="font-medium" />
      </label>
      <input
        id="pg-lmp"
        type="date"
        max={today}
        value={lmp}
        onChange={(e) => setLmp(e.target.value)}
        className="h-12 rounded-xl border-2 border-black/15 bg-white px-3 text-lg focus:border-brand"
      />
      {info && !info.ok && (
        <p role="alert" className="text-accent font-medium">
          <span className="odia block">{tr(info.error)}</span>
          <span className="block text-sm">{EN[info.error]}</span>
        </p>
      )}
      {info && info.ok && (
        <dl className="grid gap-2">
          <div className="rounded-xl bg-paper px-3 py-2">
            <dt><Bi k="pg.edd" /></dt>
            <dd className="text-xl font-semibold tabular-nums">{fmt(info.edd)}</dd>
          </div>
          <div className="rounded-xl bg-paper px-3 py-2">
            <dt><Bi k="pg.ga" /></dt>
            <dd className="text-xl font-semibold tabular-nums">
              {info.weeks} <span className="odia">{tr("ui.weeks")}</span> {info.days} <span className="odia">{tr("ui.days")}</span>
              <span className="block text-sm font-normal text-muted">
                {info.weeks} {EN["ui.weeks"]} {info.days} {EN["ui.days"]}
              </span>
            </dd>
            <dd className="mt-1"><Bi k={`pg.trimester.${info.trimester}` as StringKey} /></dd>
          </div>
          <div className="rounded-xl bg-brand-soft px-3 py-2">
            <dt className="font-semibold"><Bi k="pg.next" /></dt>
            <dd><Bi k={info.next} className="font-medium" /></dd>
            {info.weeks > 12 && !info.pastEdd && <dd className="mt-1"><Bi k="pg.anc.missed" /></dd>}
          </div>
        </dl>
      )}
      <p className="text-xs text-muted">
        <span className="odia">{tr("pg.note")}</span> · {EN["pg.note"]}
      </p>
    </section>
  );
}
