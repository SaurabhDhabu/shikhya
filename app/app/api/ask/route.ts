import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "@/lib/llm";
import { contextAvailable, retrieve } from "@/lib/retrieval";
import { ASHA_TUTOR_SYSTEM, askHealthPrompt } from "@/lib/prompts";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";
import { findTerms, termHintMessage, toTermInfo } from "@/lib/termlens";
import { detectDanger } from "@/lib/danger";
import VISIT_OR from "@/lib/visit/strings.or.json";
import { EN as VISIT_EN } from "@/lib/visit/strings.en";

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

  // Danger sign found: the AI is not used. Fixed, back-translation-checked NHM steps only.
  if (danger.danger) {
    const nb = danger.signs.some((x) => ["cold_newborn", "not_feeding"].includes(x.key));
    const or = [VISIT_OR["action.red"], ...(nb ? [VISIT_OR["action.amber.lbw"]] : [])];
    const en = [VISIT_EN["action.red"], ...(nb ? [VISIT_EN["action.amber.lbw"]] : [])];
    const answer = or.map((t, i) => `${i + 1}. ${t}`).join("\n") + "\n\n" + en.map((t, i) => `${i + 1}. ${t}`).join("\n");
    return NextResponse.json(
      { answer, fixed: true, mock: false, prune: null, grounded: false, groundingAvailable: false, contextUsed: 0, termLens: false, terms: [], danger },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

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
