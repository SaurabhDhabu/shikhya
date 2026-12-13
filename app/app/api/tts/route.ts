import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";

export const runtime = "nodejs";

const Body = z
  .object({
    text: z.string().trim().min(1, "Text is empty").max(1500, "Text is too long"),
    lang: z.enum(["or", "en"]).default("or"),
  })
  .strict();

const LANG = { or: "od-IN", en: "en-IN" } as const;

/** Odia/English text to speech via Sarvam bulbul:v3. The key stays on the server. */
export async function POST(req: Request) {
  const limited = limitOrNull(req, "tts", 30);
  if (limited) return limited;
  const [body, err] = await parseJson(req, Body);
  if (err) return err;

  const key = process.env.SARVAM_API_KEY;
  if (!key) return jsonError(502, "Voice is not available right now.");

  try {
    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ text: body.text, target_language_code: LANG[body.lang], model: "bulbul:v3", speaker: "priya" }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      console.error("tts: sarvam returned", res.status);
      return jsonError(502, "Voice is not available right now. Please try again.");
    }
    const data = (await res.json()) as { audios?: unknown };
    // One WAV per request (text is capped at 1500 chars; the client splits longer text).
    const audio = Array.isArray(data.audios) && typeof data.audios[0] === "string" ? data.audios[0] : "";
    if (!audio) return jsonError(502, "Voice is not available right now. Please try again.");
    return NextResponse.json({ audio }, {
      headers: { "Cache-Control": "private, max-age=3600" },
    });
  } catch (e) {
    console.error("tts: request failed", e instanceof Error ? e.name : "unknown");
    return jsonError(502, "Voice is not available right now. Please try again.");
  }
}
