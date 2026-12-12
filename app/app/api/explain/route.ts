import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "@/lib/llm";
import { findQuestion } from "@/lib/questions";
import { ODIA_TUTOR_SYSTEM, explainUserPrompt } from "@/lib/prompts";
import { jsonError, limitOrNull, parseJson } from "@/lib/http";

export const runtime = "nodejs";

const Body = z.object({ questionId: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/) }).strict();

export async function POST(req: Request) {
  const limited = limitOrNull(req, "explain");
  if (limited) return limited;
  const [body, err] = await parseJson(req, Body);
  if (err) return err;

  const q = findQuestion(body.questionId);
  if (!q) return jsonError(404, "Question not found");

  try {
    const r = await complete(
      ODIA_TUTOR_SYSTEM,
      explainUserPrompt({ subject: q.subject, question: q.en.question + "\n(Odia version: " + q.or.question + ")", options: q.en.options, answerIndex: q.answer }),
    );
    return NextResponse.json(
      { explanation: r.text, mock: r.mock, prune: r.prune },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("explain: llm call failed", e instanceof Error ? e.message : "unknown");
    return jsonError(502, "AI service is unavailable right now. Please try again.");
  }
}
