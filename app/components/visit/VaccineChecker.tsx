"use client";
import { useMemo, useState } from "react";
import { VACCINES, immunizationStatus, type VxStatus } from "@/lib/visit/immunization";
import { tr } from "@/lib/visit/rules";
import { EN, type StringKey } from "@/lib/visit/strings.en";

/** UIP due checker: DOB + ticks from the MCP card → overdue / due / upcoming. Nothing stored. */
function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const name = (id: string) => `vx.n.${id}` as StringKey;
const SECTIONS: { s: VxStatus; k: StringKey; cls: string }[] = [
  { s: "overdue", k: "vx.overdue", cls: "border-red-700" },
  { s: "window", k: "vx.window", cls: "border-red-700" },
  { s: "due", k: "vx.due", cls: "border-accent" },
  { s: "upcoming", k: "vx.upcoming", cls: "border-brand" },
];

export default function VaccineChecker() {
  const [dob, setDob] = useState("");
  const [je, setJe] = useState(false);
  const [given, setGiven] = useState<Set<string>>(new Set());
  const today = localToday();
  const res = useMemo(() => (dob ? immunizationStatus(dob, today, given, je) : null), [dob, today, given, je]);
  const groups = [...new Set(VACCINES.map((v) => v.group))];

  function toggle(id: string) {
    setGiven((g) => {
      const n = new Set(g);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm">
        <span className="odia block">{tr("vx.note")}</span>
        <span className="block text-muted">{EN["vx.note"]}</span>
      </p>
      <label htmlFor="vx-dob" className="block font-medium">
        <span className="odia block">{tr("vx.dob")}</span>
        <span className="block text-sm text-muted">{EN["vx.dob"]}</span>
      </label>
      <input
        id="vx-dob"
        type="date"
        max={today}
        value={dob}
        onChange={(e) => setDob(e.target.value)}
        className="h-12 rounded-xl border-2 border-black/15 bg-white px-3 text-lg focus:border-brand"
      />
      <label className="flex items-center gap-3">
        <input type="checkbox" checked={je} onChange={(e) => setJe(e.target.checked)} className="h-6 w-6" />
        <span>
          <span className="odia">{tr("vx.je_district")}</span> · <span className="text-sm text-muted">{EN["vx.je_district"]}</span>
        </span>
      </label>

      {res && !res.ok && (
        <p role="alert" className="font-medium text-accent">
          <span className="odia block">{tr(res.error)}</span>
          <span className="block text-sm">{EN[res.error]}</span>
        </p>
      )}

      {res && res.ok && (
        <section className="space-y-3" aria-live="polite">
          {res.rows.every((r) => r.status === "given" || r.status === "upcoming") && (
            <p className="rounded-xl bg-white p-3 font-medium">
              <span className="odia">{tr("vx.all_done")}</span> · {EN["vx.all_done"]}
            </p>
          )}
          {SECTIONS.map(({ s, k, cls }) => {
            const rows = res.rows.filter((r) => r.status === s).slice(0, s === "upcoming" ? 5 : 99);
            if (!rows.length) return null;
            return (
              <div key={s} className={`rounded-2xl border-l-8 bg-white p-4 shadow-sm ${cls}`}>
                <h3 className="font-semibold">
                  <span className="odia">{tr(k)}</span> <span className="text-sm text-muted">· {EN[k]}</span>
                </h3>
                <ul className="mt-1 space-y-1">
                  {rows.map((r) => (
                    <li key={r.id}>
                      <span className="odia">{tr(name(r.id))}</span>{" "}
                      <span className="text-sm text-muted">
                        · {EN[name(r.id)]} · {r.dueFrom}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}

      <section className="space-y-2">
        <h3 className="font-semibold">
          <span className="odia">{tr("vx.tick")}</span> <span className="text-sm text-muted">· {EN["vx.tick"]}</span>
        </h3>
        {groups.map((g) => (
          <fieldset key={g} className="rounded-2xl border border-black/5 bg-white p-3">
            <legend className="px-1 text-sm font-semibold">
              <span className="odia">{tr(g)}</span> · {EN[g]}
            </legend>
            <div className="grid gap-1">
              {VACCINES.filter((v) => v.group === g && (!v.je || je)).map((v) => (
                <label key={v.id} className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" checked={given.has(v.id)} onChange={() => toggle(v.id)} className="h-6 w-6" />
                  <span>
                    <span className="odia">{tr(name(v.id))}</span> <span className="text-sm text-muted">· {EN[name(v.id)]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </section>
    </div>
  );
}
