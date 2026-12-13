"use client";
import { useId, useState } from "react";

/**
 * "Report wrong Odia" button + small form. Reports stay in a localStorage queue on
 * this phone (no name, no phone number) until the ASHA sends them on WhatsApp
 * (wa.me with no number, so she chooses the trainer) or downloads them as a file.
 * Usage: <ReportOdia where="ask" itemId={id} odiaText={text} />
 */
export type OdiaReport = { where: string; itemId: string; odiaText: string; issue: Issue; suggestion: string; ts: string };
type Issue = "wrong_word" | "wrong_meaning" | "hard_to_understand" | "other";

const KEY = "shikhya.odia.reports.v1";
const ISSUES: { key: Issue; en: string; or: string }[] = [
  { key: "wrong_word", en: "Wrong word", or: "ଭୁଲ ଶବ୍ଦ" },
  { key: "wrong_meaning", en: "Wrong meaning", or: "ଭୁଲ ଅର୍ଥ" },
  { key: "hard_to_understand", en: "Hard to understand", or: "ବୁଝିବା କଷ୍ଟ" },
  { key: "other", en: "Other", or: "ଅନ୍ୟ" },
];

export function loadReports(): OdiaReport[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function saveReports(r: OdiaReport[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(r.slice(-200)));
  } catch {
    // storage blocked
  }
}

export function reportsBundle(r: OdiaReport[]): string {
  const lines = r.map(
    (x, i) =>
      `${i + 1}. [${x.where}/${x.itemId}] ${ISSUES.find((s) => s.key === x.issue)?.en ?? x.issue}\nOdia: ${x.odiaText.slice(0, 300)}${x.suggestion ? `\nSuggested: ${x.suggestion}` : ""}`,
  );
  return `Shikhya: Odia corrections (${r.length})\n\n${lines.join("\n\n")}`;
}

export default function ReportOdia({ where, itemId, odiaText }: { where: string; itemId: string; odiaText: string }) {
  const [open, setOpen] = useState(false);
  const [issue, setIssue] = useState<Issue>("wrong_word");
  const [suggestion, setSuggestion] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const id = useId();

  function toggle() {
    setOpen((v) => !v);
    setSaved(false);
    setCount(loadReports().length);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const all = [...loadReports(), { where, itemId, odiaText: odiaText.slice(0, 1000), issue, suggestion: suggestion.slice(0, 300), ts: new Date().toISOString() }];
    saveReports(all);
    setCount(all.length);
    setSuggestion("");
    setSaved(true);
  }
  function sendWhatsApp() {
    const all = loadReports();
    if (!all.length) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(reportsBundle(all).slice(0, 3500))}`, "_blank", "noopener");
  }
  function download() {
    const blob = new Blob([JSON.stringify(loadReports(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shikhya-odia-reports.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="text-sm">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={id}
        className="min-h-9 text-muted underline underline-offset-4 hover:text-ink"
      >
        Report wrong Odia · <span className="odia">ଭୁଲ ଓଡ଼ିଆ ଜଣାନ୍ତୁ</span>
      </button>
      {open && (
        <form id={id} onSubmit={submit} className="mt-2 space-y-3 rounded-xl border border-black/10 bg-paper p-3">
          <fieldset className="space-y-1">
            <legend className="font-medium">What is wrong? · <span className="odia">କ&apos;ଣ ଭୁଲ?</span></legend>
            <div className="flex flex-wrap gap-2">
              {ISSUES.map((s) => (
                <label key={s.key} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3">
                  <input type="radio" name={`${id}-issue`} checked={issue === s.key} onChange={() => setIssue(s.key)} />
                  <span>{s.en}</span> <span className="odia text-muted">{s.or}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-1">
            <span className="font-medium">Better Odia (optional) · <span className="odia">ଠିକ୍ ଓଡ଼ିଆ</span></span>
            <textarea
              value={suggestion}
              maxLength={300}
              onChange={(e) => setSuggestion(e.target.value)}
              rows={2}
              lang="or"
              className="odia w-full rounded-lg border border-black/15 bg-white p-2"
            />
            <span className="text-xs text-muted">{suggestion.length}/300 · No names or phone numbers, please.</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="min-h-10 rounded-full bg-brand px-4 text-white font-medium">
              Save report
            </button>
            <button type="button" onClick={sendWhatsApp} disabled={!count} className="min-h-10 rounded-full border border-brand/30 px-4 text-brand disabled:opacity-40">
              Send all reports on WhatsApp{count ? ` (${count})` : ""}
            </button>
            <button type="button" onClick={download} disabled={!count} className="min-h-10 rounded-full border border-black/15 px-4 disabled:opacity-40">
              Download as file
            </button>
          </div>
          {saved && (
            <p role="status" className="text-emerald-800">
              Saved on this phone. <span className="odia">ଧନ୍ୟବାଦ!</span>
            </p>
          )}
        </form>
      )}
    </div>
  );
}
