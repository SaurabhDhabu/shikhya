"use client";
import { useEffect, useRef, useState } from "react";
import { tr, type Flag, type Level, type VisitType } from "@/lib/visit/rules";
import { EN } from "@/lib/visit/strings.en";
import { SLIP_H, SLIP_W, drawSlip, slipContent, slipFileName } from "@/lib/visit/slip";

/** The page's Odia font-family list (next/font class names), read from a `.odia` element. */
function odiaFamily(): string {
  const probe = document.createElement("span");
  probe.className = "odia";
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.textContent = "ଶିକ୍ଷା";
  document.body.appendChild(probe);
  const fam = getComputedStyle(probe).fontFamily;
  probe.remove();
  return fam || "'Noto Sans Oriya', sans-serif";
}

async function render(type: VisitType, level: Level, flags: Flag[]): Promise<{ blob: Blob; name: string }> {
  const now = new Date();
  const content = slipContent(type, level, flags, now);
  if (!content) throw new Error("no slip for green");
  const family = odiaFamily();
  // Odia glyphs must be loaded before drawing, or the canvas falls back to boxes.
  if (document.fonts) {
    await Promise.all([600, 700, 400].map((w) => document.fonts.load(`${w} 32px ${family}`, "ଶିକ୍ଷା ରେଫରାଲ"))).catch(() => {});
    await document.fonts.ready;
  }
  const canvas = document.createElement("canvas");
  canvas.width = SLIP_W;
  canvas.height = SLIP_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  drawSlip(ctx, content, family);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
  if (!blob) throw new Error("no blob");
  return { blob, name: slipFileName(now) };
}

export default function ReferralSlip({ type, level, flags }: { type: VisitType; level: Level; flags: Flag[] }) {
  const [state, setState] = useState<"idle" | "making" | "ready" | "error">("idle");
  const [slip, setSlip] = useState<{ blob: Blob; name: string; url: string } | null>(null);
  const urlRef = useRef<string | null>(null);

  const revoke = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };
  useEffect(() => revoke, []);
  // The answers changed: the old slip is stale.
  const key = `${type}:${level}:${flags.map((f) => f.itemId).join(",")}`;
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    if (slip) {
      setSlip(null);
      setState("idle");
    }
  }

  if (level === "green") return null;

  async function make() {
    setState("making");
    try {
      const r = await render(type, level, flags);
      revoke();
      const url = URL.createObjectURL(r.blob);
      urlRef.current = url;
      setSlip({ ...r, url });
      setState("ready");
    } catch {
      setState("error");
    }
  }

  function download() {
    if (!slip) return;
    const a = document.createElement("a");
    a.href = slip.url;
    a.download = slip.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function share() {
    if (!slip) return;
    const file = new File([slip.blob], slip.name, { type: "image/png" });
    if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: EN["slip.button"] });
      } catch {
        // cancelled by the user: nothing to do
      }
      return;
    }
    download();
  }

  const btn = "min-h-12 w-full rounded-xl border-2 px-3 font-semibold";
  return (
    <section className="space-y-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
      {state !== "ready" && (
        <button
          type="button"
          onClick={make}
          disabled={state === "making"}
          className={`${btn} ${level === "red" ? "border-red-700 text-red-800 hover:bg-red-50" : "border-accent text-accent hover:bg-amber-50"} bg-white disabled:opacity-70`}
        >
          {state === "making" ? (
            <>
              <span className="odia">{tr("slip.making")}</span> · {EN["slip.making"]}
            </>
          ) : (
            <>
              <span className="odia">{tr("slip.button")}</span> · {EN["slip.button"]}
            </>
          )}
        </button>
      )}
      {state === "error" && (
        <p className="text-sm text-rose-700">
          <span className="odia">{tr("slip.error")}</span> · {EN["slip.error"]}
        </p>
      )}
      {state === "ready" && slip && (
        <div className="space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
          <img
            src={slip.url}
            alt={`${EN["slip.button"]}: ${EN[level === "red" ? "ui.level.red" : "ui.level.amber"]}`}
            width={SLIP_W}
            height={SLIP_H}
            className="h-auto w-full rounded-xl border border-black/10 shadow"
          />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={share} className={`${btn} border-brand bg-brand text-white hover:opacity-90`}>
              <span className="odia">{tr("slip.share")}</span> · {EN["slip.share"]}
            </button>
            <button type="button" onClick={download} className={`${btn} border-brand bg-white text-brand hover:bg-brand-soft`}>
              <span className="odia">{tr("slip.download")}</span> · {EN["slip.download"]}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setState("idle");
              setSlip(null);
              revoke();
            }}
            className="min-h-11 w-full rounded-full border border-black/15 bg-white px-4 text-sm font-medium hover:border-brand"
          >
            <span className="odia">{tr("slip.close")}</span> · {EN["slip.close"]}
          </button>
        </div>
      )}
    </section>
  );
}
