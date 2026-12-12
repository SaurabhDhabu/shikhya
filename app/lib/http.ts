import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { rateLimit } from "./ratelimit";

/** Best-effort client IP. Used only as an in-memory rate-limit key; never stored or logged. */
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);
  return (req.headers.get("x-real-ip") ?? "unknown").slice(0, 64);
}

export function jsonError(status: number, error: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Returns a 429 response if the caller is over the limit, otherwise null. */
export function limitOrNull(req: Request, route: string, limit = 20) {
  const r = rateLimit(`${route}:${clientIp(req)}`, limit);
  if (r.ok) return null;
  return NextResponse.json(
    { error: "Too many requests. Please wait a minute." },
    { status: 429, headers: { "Retry-After": String(r.retryAfterSec), "Cache-Control": "no-store" } },
  );
}

const MAX_JSON_BYTES = 8 * 1024;

/** Parse a small JSON body and validate it. Returns [data, null] or [null, errorResponse]. */
export async function parseJson<T>(
  req: Request,
  schema: ZodType<T>,
): Promise<[T, null] | [null, NextResponse]> {
  const ct = req.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().startsWith("application/json")) {
    return [null, jsonError(415, "Content-Type must be application/json")];
  }
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_JSON_BYTES) return [null, jsonError(413, "Request too large")];
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return [null, jsonError(400, "Could not read request body")];
  }
  if (raw.length > MAX_JSON_BYTES) return [null, jsonError(413, "Request too large")];
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return [null, jsonError(400, "Invalid JSON")];
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return [null, jsonError(400, "Invalid input", { issues: parsed.error.issues.map((i) => i.message).slice(0, 5) })];
  }
  return [parsed.data, null];
}
