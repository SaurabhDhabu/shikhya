import { z } from "zod";
import { synthesize, ttsConfigured } from "@/lib/gnani";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";

export const runtime = "nodejs";

const Body = z.object({ text: z.string().trim().min(1).max(2000) }).strict();

export async function POST(req: Request) {
  const limited = limitOrNull(req, "tts", 10);
  if (limited) return limited;
  if (!ttsConfigured()) {
    return jsonError(501, "Read-aloud is not available yet.", { code: "voice_unavailable" });
  }
  const [body, err] = await parseJson(req, Body);
  if (err) return err;
  try {
    const { audio, contentType } = await synthesize(body.text);
    return new Response(audio, { headers: { "Content-Type": contentType, "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("tts failed", e instanceof Error ? e.message : "unknown");
    return jsonError(502, "Read-aloud failed. Please try again.");
  }
}
