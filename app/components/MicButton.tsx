"use client";
import { useEffect, useRef, useState } from "react";

type State = "idle" | "starting" | "recording" | "sending" | "error";

const MAX_MS = 30_000;
const TARGET_RATE = 16_000;

/** Encode mono float samples as 16-bit PCM WAV. */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0, o = 44; i < samples.length; i++, o += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

/** Decode whatever the browser recorded (webm/ogg/mp4) and re-encode as 16 kHz mono WAV, capped at 30 s. */
async function toWav(blob: Blob): Promise<Blob> {
  const AC: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const secs = Math.min(decoded.duration, MAX_MS / 1000);
    const length = Math.max(1, Math.ceil(secs * TARGET_RATE));
    const off = new OfflineAudioContext(1, length, TARGET_RATE);
    const src = off.createBufferSource();
    src.buffer = decoded; // multi-channel input is down-mixed to the 1-channel destination
    src.connect(off.destination);
    src.start();
    const rendered = await off.startRendering();
    return encodeWav(rendered.getChannelData(0), TARGET_RATE);
  } finally {
    ctx.close().catch(() => {});
  }
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  for (const m of ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"]) {
    if (MediaRecorder.isTypeSupported?.(m)) return m;
  }
  return undefined;
}

function MicIcon({ recording }: { recording: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {recording ? (
        <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" />
      ) : (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <path d="M12 18v3" />
        </>
      )}
    </svg>
  );
}

/**
 * Press to speak Odia, press again to stop (auto-stops at 30 s). The clip is sent once to /api/stt
 * for transcription and is never stored.
 * Usage: <MicButton onTranscript={(t) => setText((x) => (x ? `${x} ${t}` : t))} />
 */
export default function MicButton({ onTranscript, className = "" }: { onTranscript: (t: string) => void; className?: string }) {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");
  const [secs, setSecs] = useState(0);
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timers = useRef<{ stop?: ReturnType<typeof setTimeout>; tick?: ReturnType<typeof setInterval> }>({});
  const cbRef = useRef(onTranscript);
  cbRef.current = onTranscript;

  function release() {
    clearTimeout(timers.current.stop);
    clearInterval(timers.current.tick);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  useEffect(
    () => () => {
      if (recRef.current) recRef.current.onstop = null;
      if (recRef.current?.state === "recording") recRef.current.stop();
      release();
    },
    [],
  );

  async function send(blob: Blob) {
    setState("sending");
    let file: Blob = blob;
    try {
      file = await toWav(blob);
    } catch {
      // Could not decode locally: send the original recording (Sarvam accepts webm/ogg too).
    }
    const fd = new FormData();
    const type = (file.type || "audio/webm").split(";")[0];
    fd.append("file", new Blob([file], { type }), type === "audio/wav" ? "clip.wav" : "clip");
    try {
      const res = await fetch("/api/stt", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not understand the recording.");
      const t = typeof data.transcript === "string" ? data.transcript.trim() : "";
      if (!t) {
        setMessage("କିଛି ଶୁଣାଗଲା ନାହିଁ · Nothing heard. Please try again.");
        setState("error");
        return;
      }
      cbRef.current(t);
      setMessage("");
      setState("idle");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not understand the recording.");
      setState("error");
    }
  }

  async function start() {
    setMessage("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMessage("This browser cannot record audio. Please type your question.");
      setState("error");
      return;
    }
    setState("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setMessage(
        name === "NotAllowedError" || name === "SecurityError"
          ? "ମାଇକ୍ ଅନୁମତି ନାହିଁ · Microphone permission was denied. Allow the microphone in your browser settings, or type instead."
          : name === "NotFoundError"
            ? "No microphone found. Please type your question."
            : "Could not start the microphone. Please type your question.",
      );
      setState("error");
      return;
    }
    streamRef.current = stream;
    const mime = pickMime();
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    const parts: Blob[] = [];
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) parts.push(ev.data);
    };
    rec.onstop = () => {
      release();
      recRef.current = null;
      const blob = new Blob(parts, { type: rec.mimeType || mime || "audio/webm" });
      if (blob.size === 0) {
        setMessage("Nothing was recorded. Please try again.");
        setState("error");
        return;
      }
      void send(blob);
    };
    recRef.current = rec;
    rec.start();
    setSecs(0);
    setState("recording");
    const t0 = Date.now();
    timers.current.tick = setInterval(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 500);
    timers.current.stop = setTimeout(() => stop(), MAX_MS);
  }

  function stop() {
    if (recRef.current?.state === "recording") recRef.current.stop();
  }

  const recording = state === "recording";
  const busy = state === "starting" || state === "sending";
  const visible = recording
    ? `ଶୁଣୁଛି… · Listening… ${secs}s`
    : state === "sending"
      ? "ଲେଖୁଛି… · Writing…"
      : state === "starting"
        ? "…"
        : "କୁହନ୍ତୁ · Speak";

  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => (recording ? stop() : start())}
        disabled={busy}
        aria-pressed={recording}
        aria-label={recording ? "Stop recording" : "Speak your question in Odia"}
        className={`odia inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition disabled:opacity-60 ${
          recording ? "border-red-700 bg-red-700 text-white" : "border-brand/40 bg-white text-brand hover:bg-brand-soft"
        }`}
      >
        {state === "sending" ? (
          <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <MicIcon recording={recording} />
        )}
        <span>{visible}</span>
      </button>
      <span aria-live="polite" className="max-w-xs text-xs text-rose-700">
        {state === "error" ? message : ""}
      </span>
    </span>
  );
}
