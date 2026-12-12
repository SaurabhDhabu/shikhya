import { NextResponse } from "next/server";
import { z } from "zod";
import { sttConfigured, transcribe } from "@/lib/gnani";
import { jsonError, limitOrNull } from "@/lib/http";

export const runtime = "nodejs";

const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // ~5 MB, about a minute of compressed speech

const AudioMeta = z.object({
  size: z.number().int().positive().max(MAX_AUDIO_BYTES, "Recording is too long"),
  type: z.string().regex(/^audio\/[a-z0-9.+-]+(;.*)?$/i, "Not an audio file").max(100),
});

export async function POST(req: Request) {
  const limited = limitOrNull(req, "stt", 10);
  if (limited) return limited;
  if (!sttConfigured()) {
    return jsonError(501, "Voice unavailable, please type your question.", { code: "voice_unavailable" });
  }
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_AUDIO_BYTES + 64 * 1024) return jsonError(413, "Recording is too long");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError(400, "Expected multipart/form-data");
  }
  const file = form.get("audio");
  if (!(file instanceof Blob)) return jsonError(400, "Missing 'audio' file");
  const meta = AudioMeta.safeParse({ size: file.size, type: file.type });
  if (!meta.success) return jsonError(400, meta.error.issues[0]?.message ?? "Invalid audio");

  try {
    const ext = file.type.includes("ogg") ? "ogg" : file.type.includes("mp4") ? "m4a" : file.type.includes("wav") ? "wav" : "webm";
    const r = await transcribe(file, `speech.${ext}`);
    return NextResponse.json(r, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("stt failed", e instanceof Error ? e.message : "unknown");
    return jsonError(502, "Could not understand the audio. Please type your question.", { code: "stt_failed" });
  }
}
