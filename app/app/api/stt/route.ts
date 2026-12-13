import { NextResponse } from "next/server";
import { jsonError, limitOrNull } from "@/lib/http";

export const runtime = "nodejs";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SECONDS = 30;

/** Duration of a PCM WAV from its header, or null if it is not a WAV we can read. */
function wavSeconds(buf: Buffer): number | null {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") return null;
  let off = 12;
  let byteRate = 0;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "fmt " && off + 16 <= buf.length) byteRate = buf.readUInt32LE(off + 16);
    if (id === "data") return byteRate > 0 ? Math.min(size, buf.length - off - 8) / byteRate : null;
    off += 8 + size + (size % 2);
  }
  return null;
}

/**
 * Odia speech to text via Sarvam saarika:v2.5. The audio is forwarded once and never stored or logged.
 */
export async function POST(req: Request) {
  const limited = limitOrNull(req, "stt", 20);
  if (limited) return limited;

  const ct = (req.headers.get("content-type") ?? "").toLowerCase();
  if (!ct.startsWith("multipart/form-data")) return jsonError(415, "Content-Type must be multipart/form-data");
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BYTES + 16 * 1024) return jsonError(413, "Recording is too large (max 2 MB)");

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return jsonError(400, "Could not read the recording");
  }
  if (!file || typeof file === "string") return jsonError(400, "No recording received");
  const type = (file.type || "").toLowerCase();
  if (!type.startsWith("audio/")) return jsonError(415, "Only audio files are accepted");
  if (file.size === 0) return jsonError(400, "The recording is empty");
  if (file.size > MAX_BYTES) return jsonError(413, "Recording is too large (max 2 MB)");

  const buf = Buffer.from(await file.arrayBuffer());
  const secs = wavSeconds(buf);
  if (secs !== null && secs > MAX_SECONDS + 1) return jsonError(413, "Recording is too long (max 30 seconds)");

  const key = process.env.SARVAM_API_KEY;
  if (!key) return jsonError(502, "Voice input is not available right now.");

  try {
    const fd = new FormData();
    const ext = type.includes("wav") ? "wav" : type.includes("webm") ? "webm" : type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "audio";
    fd.append("file", new Blob([new Uint8Array(buf)], { type: type.split(";")[0] }), `clip.${ext}`);
    fd.append("model", "saarika:v2.5");
    fd.append("language_code", "od-IN");
    const res = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: { "api-subscription-key": key },
      body: fd,
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.error("stt: sarvam returned", res.status);
      return jsonError(502, "Could not understand the recording right now. Please try again or type.");
    }
    const data = (await res.json()) as { transcript?: unknown };
    const transcript = typeof data.transcript === "string" ? data.transcript.trim() : "";
    return NextResponse.json({ transcript }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("stt: request failed", e instanceof Error ? e.name : "unknown");
    return jsonError(502, "Could not understand the recording right now. Please try again or type.");
  }
}
