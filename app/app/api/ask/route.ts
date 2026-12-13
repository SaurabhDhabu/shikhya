import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "@/lib/llm";
import { contextAvailable, retrieve } from "@/lib/retrieval";
import { ODIA_TUTOR_SYSTEM, askUserPrompt } from "@/lib/prompts";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";
import { findTerms, termHintMessage, toTermInfo } from "@/lib/termlens";

export const runtime = "nodejs";

const Body = z
  .object({
    question: z.string().trim().min(2, "Question is too short").max(1000, "Question is too long"),
    // true: retrieve Adaption-invented Odia notes as context. false: plain model (the base for comparison).
    grounded: z.boolean().default(true),
    // true: add Odia→English science term hints (Adaption-built lexicon) as a system message.
    termLens: z.boolean().default(true),
  })
  .strict();

export async function POST(req: Request) {
  const limited = limitOrNull(req, "ask");
  if (limited) return limited;
  const [body, err] = await parseJson(req, Body);
  if (err) return err;

  try {
    const groundingAvailable = body.grounded ? await contextAvailable() : false;
    const context = groundingAvailable ? await retrieve(body.question, 3) : [];
    const hits = body.termLens ? findTerms(body.question) : [];
    const hint = termHintMessage(hits);
    const r = await complete(ODIA_TUTOR_SYSTEM, askUserPrompt(body.question, context), hint ? [hint] : []);
    return NextResponse.json(
      {
        answer: r.text,
        mock: r.mock,
        prune: r.prune,
        grounded: body.grounded,
        groundingAvailable,
        contextUsed: context.length,
        termLens: body.termLens,
        terms: toTermInfo(hits),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("ask: llm call failed", e instanceof Error ? e.message : "unknown");
    return jsonError(502, "AI service is unavailable right now. Please try again.");
  }
}
