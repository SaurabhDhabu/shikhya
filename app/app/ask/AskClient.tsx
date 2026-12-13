"use client";
import { useEffect, useRef, useState } from "react";
import PruneChip from "@/components/PruneChip";
import Markdown from "@/components/Markdown";

type Turn = {
  id: number;
  question: string;
  answer?: string;
  prune?: unknown;
  mock?: boolean;
  error?: string;
  loading: boolean;
};

const MAX_LEN = 1000;
const MAX_RECORD_MS = 30_000;

export default function AskClient() {
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      recRef.current?.stream.getTracks().forEach((t) => t.stop());
      audioRef.current?.pause();
    };
  }, []);

  async function ask(question: string) {
    const q = question.trim();
    if (q.length < 2) return;
    const id = nextId.current++;
    setTurns((t) => [{ id, question: q, loading: true }, ...t]);
    setText("");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Something went wrong");
      setTurns((t) =>
        t.map((x) => (x.id === id ? { ...x, loading: false, answer: data.answer, prune: data.prune, mock: Boolean(data.mock) } : x)),
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, loading: false, error: msg } : x)));
    }
  }

  async function startRecording() {
    setVoiceNote(null);
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceNote("Voice is not supported on this browser. Please type.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearTimeout(timerRef.current);
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        await transcribe(blob);
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
      timerRef.current = setTimeout(() => rec.state === "recording" && rec.stop(), MAX_RECORD_MS);
    } catch {
      setVoiceNote("Microphone permission denied. Please type your question.");
    }
  }

  function stopRecording() {
    setRecording(false);
    if (recRef.current?.state === "recording") recRef.current.stop();
  }

  async function transcribe(blob: Blob) {
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append("audio", blob, "speech.webm");
      const res = await fetch("/api/stt", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (res.status === 501) {
        setVoiceNote("Voice unavailable, please type. · ଭଏସ୍ ଉପଲବ୍ଧ ନାହିଁ, ଦୟାକରି ଟାଇପ୍ କରନ୍ତୁ।");
        return;
      }
      if (!res.ok || !data.transcript) {
        setVoiceNote(data?.error || "Could not understand the audio. Please type.");
        return;
      }
      setText(String(data.transcript).slice(0, MAX_LEN));
      if (data.language && data.language !== "or-IN") {
        setVoiceNote(`Heard using ${data.language} (Odia speech not available). Check the text, then press Ask.`);
      }
    } catch {
      setVoiceNote("Voice unavailable, please type.");
    } finally {
      setTranscribing(false);
    }
  }

  async function readAloud(turn: Turn) {
    if (!turn.answer) return;
    audioRef.current?.pause();
    setSpeakingId(turn.id);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: turn.answer.slice(0, 2000) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setVoiceNote(res.status === 501 ? "Read-aloud is not available yet." : data?.error || "Read-aloud failed.");
        setSpeakingId(null);
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setSpeakingId(null);
      };
      await audio.play();
    } catch {
      setVoiceNote("Read-aloud failed.");
      setSpeakingId(null);
    }
  }

  const busy = recording || transcribing;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ask a doubt</h1>
        <p className="odia text-muted">ଆପଣଙ୍କ ସନ୍ଦେହ ଟାଇପ୍ କରନ୍ତୁ କିମ୍ବା କୁହନ୍ତୁ</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
        className="rounded-2xl bg-white border border-black/5 shadow-sm p-4 space-y-3"
      >
        <label htmlFor="q" className="sr-only">Your question</label>
        <textarea
          id="q"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
          maxLength={MAX_LEN}
          rows={3}
          placeholder="ଉଦାହରଣ: ନିଉଟନ୍‌ଙ୍କ ଦ୍ୱିତୀୟ ନିୟମ (Newton's second law) କ'ଣ?"
          className="odia w-full resize-y rounded-xl border border-black/10 bg-paper/50 p-3 text-base outline-none focus:border-brand"
        />
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            disabled={transcribing}
            aria-pressed={recording}
            className={`min-h-11 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium border transition ${
              recording ? "bg-rose-600 text-white border-rose-600 animate-pulse" : "bg-white border-black/10 hover:border-brand/40"
            } disabled:opacity-50`}
          >
            <span aria-hidden>{recording ? "■" : "🎤"}</span>
            {recording ? "Stop" : transcribing ? "Listening…" : "Speak"}
          </button>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted tabular-nums">{text.length}/{MAX_LEN}</span>
            <button
              type="submit"
              disabled={busy || text.trim().length < 2}
              className="min-h-11 rounded-full bg-brand px-6 py-2 text-white font-medium disabled:opacity-40"
            >
              Ask <span className="odia">· ପଚାରନ୍ତୁ</span>
            </button>
          </div>
        </div>
        {voiceNote && <p className="text-sm text-accent odia" role="status">{voiceNote}</p>}
      </form>

      <ul className="space-y-4">
        {turns.map((t) => (
          <li key={t.id} className="rounded-2xl bg-white border border-black/5 shadow-sm p-5 space-y-3">
            <p className="odia text-sm text-muted">
              <span className="font-semibold text-ink">Q:</span> {t.question}
            </p>
            {t.loading && <p className="text-sm text-muted animate-pulse">Thinking in Odia…</p>}
            {t.error && <p className="text-sm text-rose-600">{t.error}</p>}
            {t.answer && (
              <>
                <Markdown text={t.answer} className="odia text-base" />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => readAloud(t)}
                    disabled={speakingId === t.id}
                    className="min-h-10 rounded-full border border-brand/30 px-4 py-1.5 text-sm text-brand font-medium hover:bg-brand-soft disabled:opacity-50"
                  >
                    🔊 {speakingId === t.id ? "Playing…" : "Read aloud"}
                  </button>
                  <PruneChip prune={t.prune} mock={t.mock} />
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
