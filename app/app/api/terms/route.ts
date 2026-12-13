import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, limitOrNull } from "@/lib/http";
import { findTerms } from "@/lib/termlens";

export const runtime = "nodejs";

// No LLM call: a pure lexicon lookup, so a looser limit than /api/ask (the UI calls this while the student types).
const Query = z
  .object({ text: z.string().max(600, "Text is too long") })
  .strict();

export async function GET(req: Request) {
  const limited = limitOrNull(req, "terms", 120);
  if (limited) return limited;
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = Query.safeParse(params);
  if (!parsed.success) {
    return jsonError(400, "Invalid input", { issues: parsed.error.issues.map((i) => i.message).slice(0, 5) });
  }
  return NextResponse.json(
    { terms: findTerms(parsed.data.text) },
    // Deterministic for a given text, so the CDN may cache it.
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=86400" } },
  );
}
