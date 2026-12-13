import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "@/lib/llm";
import { findQuestion } from "@/lib/questions";
import { cleanExplanation, findHealthQuestion } from "@/lib/health";
import { ASHA_TUTOR_SYSTEM, ODIA_TUTOR_SYSTEM, explainUserPrompt, healthExplainPrompt } from "@/lib/prompts";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";
import { findTerms, termHintMessage, toTermInfo } from "@/lib/termlens";
import { detectDanger } from "@/lib/danger";

export const runtime = "nodejs";

const Body = z
  .object({
    questionId: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/),
    // true: add Odia→English term hints (Adaption-built lexicon) as a system message.
    termLens: z.boolean().default(true),
  })
  .strict();

const odiaBody = (q: { or: { question: string; options: string[] } }) =>
  q.or.question + "\n" + q.or.options.map((o, i) => `${"ABCD"[i]}) ${o}`).join("\n");

export async function POST(req: Request) {
  const limited = limitOrNull(req, "explain");
  if (limited) return limited;
  const [body, err] = await parseJson(req, Body);
  if (err) return err;

  // Health (ASHA) questions are the default; the science set stays for method validation.
  const h = findHealthQuestion(body.questionId);
  const s = h ? undefined : findQuestion(body.questionId);
  if (!h && !s) return jsonError(404, "Question not found");
  const domain = h ? "health" : "science";

  // Same body the eval scans for hints: the Odia question plus its lettered options.
  const hits = body.termLens ? findTerms(odiaBody((h ?? s)!), domain) : [];
  const hint = termHintMessage(hits, domain);

  try {
    const r = h
      ? await complete(
          ASHA_TUTOR_SYSTEM,
          healthExplainPrompt({
            topic: h.topic_en,
            questionEn: h.en.question,
            questionOr: h.or.question,
            options: h.en.options,
            answerIndex: h.answer,
            reference: cleanExplanation(h.explanation_en),
          }),
          hint ? [hint] : [],
        )
      : await complete(
          ODIA_TUTOR_SYSTEM,
          explainUserPrompt({ subject: s!.subject, question: s!.en.question + "\n(Odia version: " + s!.or.question + ")", options: s!.en.options, answerIndex: s!.answer }),
          hint ? [hint] : [],
        );
    const danger = h ? detectDanger(`${h.en.question} ${h.en.options[h.answer]} ${h.or.question}`) : { danger: false, signs: [] };
    return NextResponse.json(
      { explanation: r.text, mock: r.mock, prune: r.prune, termLens: body.termLens, terms: toTermInfo(hits), domain, danger },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("explain: llm call failed", e instanceof Error ? e.message : "unknown");
    return jsonError(502, "AI service is unavailable right now. Please try again.");
  }
}
