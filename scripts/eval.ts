// Quick evaluation over the sample requests and the real requests in fixtures/requests.json.
// Prints, for each request: mode, label counts, settled decisions and how many AI
// suggestions our quote check downgraded. Fails if any Confirmed item lacks a verified quote.
//
//   npm run eval            -> rule-only mode
//   GEMINI_API_KEY=... npm run eval   -> uses the real AI step

import { readFileSync, existsSync } from "node:fs";
import { analyze } from "../src/lib/analyze";
import { geminiExtractorFromEnv } from "../src/lib/ai";
import { SAMPLES } from "../src/lib/samples";

async function main() {
  const extra: Array<{ id: string; text: string }> = existsSync("fixtures/requests.json")
    ? JSON.parse(readFileSync("fixtures/requests.json", "utf8"))
    : [];
  const all = [...SAMPLES.map((s) => ({ id: s.id, text: s.text })), ...extra];
  const extractor = geminiExtractorFromEnv();
  let violations = 0;

  console.log(`Requests: ${all.length} · AI step: ${extractor ? "on" : "off (rule-only)"}\n`);
  console.log("id".padEnd(18), "mode".padEnd(6), "type".padEnd(8), "conf", "uncl", "miss", "settled", "downgraded", "ms");
  for (const r of all) {
    const a = await analyze(r.text, { extractor });
    const bad = a.items.filter((i) => i.label === "confirmed" && !i.edited && (!i.verified || i.spans.length === 0));
    violations += bad.length;
    console.log(
      r.id.padEnd(18),
      a.mode.padEnd(6),
      a.projectType.padEnd(8),
      String(a.stats.confirmed).padStart(4),
      String(a.stats.unclear).padStart(4),
      String(a.stats.missing).padStart(4),
      `${a.stats.settledDecisions}/${a.decisions.length}`.padStart(7),
      String(a.stats.downgraded).padStart(10),
      String(a.stats.ms).padStart(5),
    );
    for (const b of bad) console.log(`   ✗ Confirmed without verified quote: ${b.title}`);
  }
  console.log(`\nConfirmed items without a verified quote: ${violations} (must be 0)`);
  process.exit(violations === 0 ? 0 : 1);
}

main();
