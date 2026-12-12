import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "@/lib/llm";
import { retrieve } from "@/lib/retrieval";
import { ODIA_TUTOR_SYSTEM, askUserPrompt } from "@/lib/prompts";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";

export const runtime = "nodejs";

const Body = z
  .object({ question: z.string().trim().min(2, "Question is too short").max(1000, "Question is too long") })
  .strict();

export async function POST(req: Request) {
  const limited = limitOrNull(req, "ask");
  if (limited) return limited;
  const [body, err] = await parseJson(req, Body);
  if (err) return err;

  try {
    const context = await retrieve(body.question, 3);
    const r = await complete(ODIA_TUTOR_SYSTEM, askUserPrompt(body.question, context));
    return NextResponse.json(
      { answer: r.text, mock: r.mock, prune: r.prune, contextUsed: context.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("ask: llm call failed", e instanceof Error ? e.message : "unknown");
    return jsonError(502, "AI service is unavailable right now. Please try again.");
  }
}
