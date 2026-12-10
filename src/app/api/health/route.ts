import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Lets the UI show whether the AI step is switched on. Never returns the key. */
export async function GET() {
  return NextResponse.json({
    ai: Boolean(process.env.GEMINI_API_KEY),
    model: process.env.GEMINI_API_KEY ? process.env.GEMINI_MODEL || "gemini-3.5-flash-lite" : null,
  });
}
