import "server-only";

/**
 * Gnani.ai (Vachana) voice: speech-to-text and text-to-speech for Odia.
 *
 * TODO(verify): the STT request shape below is taken from the hackathon notes
 * (POST https://api.vachana.ai/stt/v3, header X-API-Key-ID, multipart
 * `audio_file` + `language_code`). Verify it against docs.gnani.ai once the
 * key exists, including the response field that holds the transcript.
 *
 * TODO(verify): TTS is a stub. The endpoint and payload are NOT known; it only
 * runs if GNANI_TTS_URL is set, and assumes JSON {text, language_code} in,
 * raw audio bytes out. Confirm against docs.gnani.ai before relying on it.
 */
const STT_URL = "https://api.vachana.ai/stt/v3";
const FALLBACK_LANG = "hi-IN";

export class VoiceUnavailableError extends Error {}

export function sttConfigured() {
  return Boolean(process.env.GNANI_API_KEY);
}
export function ttsConfigured() {
  return Boolean(process.env.GNANI_API_KEY && process.env.GNANI_TTS_URL);
}

function primaryLang() {
  return process.env.GNANI_LANG || "or-IN";
}

function extractTranscript(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  for (const k of ["transcript", "text", "transcription", "result"]) {
    if (typeof d[k] === "string" && d[k]) return d[k] as string;
  }
  if (d.data && typeof d.data === "object") return extractTranscript(d.data);
  if (Array.isArray(d.results) && d.results.length) return extractTranscript(d.results[0]);
  return null;
}

async function sttOnce(audio: Blob, filename: string, lang: string) {
  const form = new FormData();
  form.append("audio_file", audio, filename);
  form.append("language_code", lang);
  const res = await fetch(STT_URL, {
    method: "POST",
    headers: { "X-API-Key-ID": process.env.GNANI_API_KEY as string },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) return { ok: false as const, status: res.status };
  const data = await res.json().catch(() => null);
  const transcript = extractTranscript(data);
  return transcript ? { ok: true as const, transcript } : { ok: false as const, status: 502 };
}

/** Transcribe audio. Tries GNANI_LANG (default or-IN), then falls back to hi-IN. */
export async function transcribe(
  audio: Blob,
  filename: string,
): Promise<{ transcript: string; language: string }> {
  if (!sttConfigured()) throw new VoiceUnavailableError("STT not configured");
  const langs = [primaryLang()];
  if (!langs.includes(FALLBACK_LANG)) langs.push(FALLBACK_LANG);
  for (const lang of langs) {
    const r = await sttOnce(audio, filename, lang);
    if (r.ok) return { transcript: r.transcript, language: lang };
  }
  throw new Error("Speech recognition failed");
}

/** TODO(verify): stub, see header comment. */
export async function synthesize(text: string): Promise<{ audio: ArrayBuffer; contentType: string }> {
  if (!ttsConfigured()) throw new VoiceUnavailableError("TTS not configured");
  const res = await fetch(process.env.GNANI_TTS_URL as string, {
    method: "POST",
    headers: {
      "X-API-Key-ID": process.env.GNANI_API_KEY as string,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text, language_code: primaryLang() }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`TTS failed (${res.status})`);
  const contentType = res.headers.get("content-type") ?? "audio/wav";
  if (!contentType.startsWith("audio/")) throw new Error("TTS returned non-audio");
  return { audio: await res.arrayBuffer(), contentType };
}
