import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "@/lib/llm";
import { contextAvailable, retrieve } from "@/lib/retrieval";
import { ASHA_TUTOR_SYSTEM, askHealthPrompt } from "@/lib/prompts";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";
import { findTerms, termHintMessage, toTermInfo } from "@/lib/termlens";
import { detectDanger } from "@/lib/danger";

export const runtime = "nodejs";

const Body = z
  .object({
    question: z.string().trim().min(2, "Question is too short").max(1000, "Question is too long"),
    // true: retrieve Adaption ASHA Odia notes (data/health_notes.jsonl) as context. false: plain model.
    grounded: z.boolean().default(true),
    // true: add Odia→English health term hints as a system message.
    termLens: z.boolean().default(true),
  })
  .strict();

export async function POST(req: Request) {
  const limited = limitOrNull(req, "ask");
  if (limited) return limited;
  const [body, err] = await parseJson(req, Body);
  if (err) return err;

  // Deterministic, before and independent of the model: the UI shows the referral banner from this.
  const danger = detectDanger(body.question);

  try {
    const groundingAvailable = body.grounded ? await contextAvailable("health_notes.jsonl") : false;
    const context = groundingAvailable ? await retrieve(body.question, 3, "health_notes.jsonl") : [];
    const hits = body.termLens ? findTerms(body.question, "health") : [];
    const hint = termHintMessage(hits, "health");
    const r = await complete(
      ASHA_TUTOR_SYSTEM,
      askHealthPrompt(body.question, context, danger.signs.map((s) => s.en)),
      hint ? [hint] : [],
    );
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
        danger,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("ask: llm call failed", e instanceof Error ? e.message : "unknown");
    // The referral still stands even when the AI is down.
    return jsonError(502, "AI service is unavailable right now. Please try again.", { danger });
  }
}
