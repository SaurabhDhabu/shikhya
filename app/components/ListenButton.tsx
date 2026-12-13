"use client";
import { useEffect, useRef, useState } from "react";

type Lang = "or" | "en";
type State = "idle" | "loading" | "playing" | "error";

const MAX_CHUNK = 1500;
// Per-text audio cache for this page session (base64 WAV chunks). Memory only; nothing is stored.
const cache = new Map<string, string[]>();

/** Strip markdown, then split into chunks of at most 1500 chars on sentence ends (। . ? !). */
export function speechChunks(raw: string): string[] {
  const text = raw
    .replace(/[*#_`>|]/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return [];
  const sentences = text.match(/[^।.?!]+[।.?!]*/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (let s of sentences) {
    s = s.trim();
    if (!s) continue;
    while (s.length > MAX_CHUNK) {
      if (cur) (out.push(cur), (cur = ""));
      const cut = s.lastIndexOf(" ", MAX_CHUNK) > 0 ? s.lastIndexOf(" ", MAX_CHUNK) : MAX_CHUNK;
      out.push(s.slice(0, cut).trim());
      s = s.slice(cut).trim();
    }
    if (cur && cur.length + 1 + s.length > MAX_CHUNK) (out.push(cur), (cur = ""));
    cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}

async function fetchChunk(text: string, lang: Lang, signal: AbortSignal): Promise<string> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, lang }),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || typeof data.audio !== "string") throw new Error(data?.error || "Voice is not available right now.");
  return data.audio;
}

function SpeakerIcon({ playing }: { playing: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {playing ? (
        <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" />
      ) : (
        <>
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </>
      )}
    </svg>
  );
}

/**
 * Reads text aloud with Sarvam bulbul:v3 (Odia by default). Press again to stop.
 * Usage: <ListenButton text={answer} lang="or" />
 */
export default function ListenButton({ text, lang = "or", label, className = "" }: { text: string; lang?: Lang; label?: string; className?: string }) {
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const runRef = useRef(0);

  function stop() {
    runRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    setState("idle");
  }

  useEffect(() => stop, []); // stop audio when unmounted

  async function play() {
    const chunks = speechChunks(text);
    if (chunks.length === 0) return;
    const run = ++runRef.current;
    const ac = new AbortController();
    abortRef.current = ac;
    setError("");
    const key = `${lang}:${text}`;
    let audios = cache.get(key);
    try {
      if (!audios) {
        setState("loading");
        audios = [];
        for (const c of chunks) audios.push(await fetchChunk(c, lang, ac.signal));
        cache.set(key, audios);
      }
      if (run !== runRef.current) return;
      setState("playing");
      for (const b64 of audios) {
        if (run !== runRef.current) return;
        await new Promise<void>((resolve, reject) => {
          const a = new Audio(`data:audio/wav;base64,${b64}`);
          audioRef.current = a;
          a.onended = () => resolve();
          a.onerror = () => reject(new Error("Could not play the audio."));
          a.onpause = () => {
            if (run !== runRef.current) resolve();
          };
          a.play().catch(reject);
        });
      }
      if (run === runRef.current) {
        audioRef.current = null;
        setState("idle");
      }
    } catch (e) {
      if (run !== runRef.current || ac.signal.aborted) return;
      setError(e instanceof Error ? e.message : "Voice is not available right now.");
      setState("error");
    }
  }

  const busy = state === "loading" || state === "playing";
  const visible =
    state === "loading" ? "ଲୋଡ ହେଉଛି… · Loading…" : state === "playing" ? "ବନ୍ଦ କରନ୍ତୁ · Stop" : (label ?? "ଶୁଣନ୍ତୁ · Listen");
  const aria =
    state === "loading" ? "Loading audio, press to cancel" : state === "playing" ? "Stop reading aloud" : `Read aloud${lang === "or" ? " in Odia" : ""}`;

  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => (busy ? stop() : play())}
        aria-label={aria}
        aria-pressed={state === "playing"}
        disabled={!text.trim()}
        className={`odia inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition disabled:opacity-40 ${
          state === "playing" ? "border-brand bg-brand text-white" : "border-brand/40 bg-white text-brand hover:bg-brand-soft"
        }`}
      >
        {state === "loading" ? (
          <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <SpeakerIcon playing={state === "playing"} />
        )}
        <span>{visible}</span>
      </button>
      <span aria-live="polite" className="text-xs text-rose-700">
        {state === "error" ? error : ""}
      </span>
    </span>
  );
}
