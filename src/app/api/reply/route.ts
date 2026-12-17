import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeReply } from "@/lib/reply";
import { geminiExtractorFromEnv } from "@/lib/ai";
import { DECISION_IDS } from "@/lib/types";
import { MAX_CHARS } from "@/lib/text";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  reply: z.string(),
  open: z.array(z.enum(DECISION_IDS)).max(DECISION_IDS.length),
  questions: z.array(z.string().max(400)).max(10),
});

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = Number(process.env.RATE_LIMIT_PER_10_MIN) || 20; // raised only for the end-to-end tests
const hits = new Map<string, { count: number; reset: number }>();

/** Warm-up: the page calls this when it opens, so the first real request doesn't wait for a cold start. */
export function GET() {
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const e = hits.get(ip);
  if (!e || e.reset < now) hits.set(ip, { count: 1, reset: now + WINDOW_MS });
  else if (++e.count > LIMIT) {
    return NextResponse.json({ error: "Too many requests. Please wait a few minutes and try again." }, { status: 429 });
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const reply = body.reply.trim();
  if (!reply) return NextResponse.json({ error: "Paste the client’s reply first." }, { status: 400 });
  if (reply.length > MAX_CHARS) {
    return NextResponse.json({ error: `Please keep it under ${MAX_CHARS.toLocaleString()} characters.` }, { status: 413 });
  }

  // We never log or store the reply text.
  try {
    const result = await analyzeReply(reply, body.open, body.questions, { extractor: geminiExtractorFromEnv() });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Something went wrong while checking the reply. Please try again." }, { status: 500 });
  }
}
