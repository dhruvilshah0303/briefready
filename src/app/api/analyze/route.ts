import { NextResponse } from "next/server";
import { z } from "zod";
import { analyze } from "@/lib/analyze";
import { geminiExtractorFromEnv } from "@/lib/ai";
import { MAX_CHARS } from "@/lib/text";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ text: z.string() });

// Simple per-IP rate limit: 20 analyses per 10 minutes.
// Note: on serverless hosting each instance keeps its own counter, so this is
// a basic guard against abuse, not a strict global limit.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = Number(process.env.RATE_LIMIT_PER_10_MIN) || 20; // raised only for the end-to-end tests
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > LIMIT;
}

/** Warm-up: the page calls this when it opens, so the first real request doesn't wait for a cold start. */
export function GET() {
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests. Please wait a few minutes and try again." }, { status: 429 });
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Send JSON like { \"text\": \"...\" }." }, { status: 400 });
  }

  const text = body.text.trim();
  if (!text) return NextResponse.json({ error: "Paste a project request first." }, { status: 400 });
  if (text.length > MAX_CHARS) {
    return NextResponse.json({ error: `Please keep it under ${MAX_CHARS.toLocaleString()} characters.` }, { status: 413 });
  }

  // We never log or store the request text.
  try {
    const analysis = await analyze(text, { extractor: geminiExtractorFromEnv() });
    return NextResponse.json(analysis, { headers: { "Cache-Control": "no-store" } });
  } catch {
    // analyze() already falls back to rule checks if the AI fails; this only catches a bug in our own code.
    return NextResponse.json({ error: "Something went wrong while checking the request. Please try again." }, { status: 500 });
  }
}
