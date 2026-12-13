import "server-only";
import OpenAI from "openai";

/**
 * All LLM traffic goes through the Prune gateway (OpenAI-compatible).
 * Provider keys live in the Prune vault; only PRUNE_API_KEY is held here, server-side.
 */
export type PruneMeta = Record<string, unknown> | null;
export type LlmResult = { text: string; prune: PruneMeta; mock: boolean };

const DEFAULT_BASE_URL = "https://api.withprune.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

let client: OpenAI | null = null;
function getClient(): OpenAI | null {
  const apiKey = process.env.PRUNE_API_KEY;
  if (!apiKey) return null;
  if (!client) {
    client = new OpenAI({
      apiKey,
      baseURL: process.env.PRUNE_BASE_URL || DEFAULT_BASE_URL,
      timeout: 45_000,
      maxRetries: 1,
    });
  }
  return client;
}

export function llmConfigured() {
  return Boolean(process.env.PRUNE_API_KEY);
}

/**
 * `extraSystem` messages go after the main system prompt and before the user turn,
 * in the same position the eval puts its Term Lens hints.
 */
export async function complete(system: string, user: string, extraSystem: string[] = []): Promise<LlmResult> {
  const c = getClient();
  if (!c) {
    return {
      mock: true,
      prune: null,
      text:
        "[MOCK RESPONSE: PRUNE_API_KEY is not set on the server]\n" +
        "ଏହା ଏକ ପରୀକ୍ଷାମୂଳକ ଉତ୍ତର (placeholder)। ପ୍ରକୃତ ଉତ୍ତର ପାଇଁ ସର୍ଭରରେ PRUNE_API_KEY ସେଟ୍ କରନ୍ତୁ।\n" +
        "This is a placeholder, not a real AI answer.",
    };
  }
  const resp = await c.chat.completions.create({
    model: process.env.LLM_MODEL || DEFAULT_MODEL,
    temperature: 0.2,
    max_tokens: 900,
    messages: [
      { role: "system", content: system },
      ...extraSystem.map((content) => ({ role: "system" as const, content })),
      { role: "user", content: user },
    ],
  });
  const text = resp.choices[0]?.message?.content?.trim() ?? "";
  // Prune attaches its metadata (cost, optimizations, receipt_signature) to the body.
  // Shape is not documented to us yet, so pass it through untouched.
  const raw = (resp as unknown as { prune_metadata?: unknown }).prune_metadata;
  const prune = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  return { text, prune, mock: false };
}
