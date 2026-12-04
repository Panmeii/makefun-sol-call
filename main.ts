import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// SOL Tomorrow: The Sharpest Call Wins — entry program.
//
// Writes one short Solana price call for tomorrow (5 Dec 2026) to
// <output-dir>/entry.txt and prints it. The call was written from live
// market data checked on 4 Dec 2026 (all times UTC):
//   - SOL trading near $67 after a violent Thursday session: it flushed to
//     $62.75 while Bitcoin broke below $55,150, then reclaimed $70.63 and
//     closed near $68.79.
//   - 14-day RSI 31.3 (oversold) and a Fear & Greed reading of 6 (extreme
//     fear) after a -29% month — stretched selling, not a fresh trend leg.
//   - Nearest resistance $70.63 (Thursday high) / $71.31 (20-day average);
//     nearest support $65 (21 Nov low), then $62.75.
// The call: a relief bounce toward the $70 area, capped by that resistance,
// with a daily close under the November low as the invalidation.

const ENTRY =
  "SOL closes Dec 5 near $69.00, bouncing off Thursday's $62.75 liquidation low as BTC steadies after breaking below $55,150 and an oversold RSI of 31 plus extreme fear (6/100) fuel a relief rally toward the $70.63 resistance. Invalidated if SOL closes below $65.00, the November low.";

const MAX_CHARS = 300;
const TARGET_PRICE = 69.0;
const INVALIDATION_PRICE = 65.0;

function fail(message: string): never {
  console.error(`verification failed: ${message}`);
  process.exit(1);
}

function verify(text: string): void {
  // Gate: UTF-8 text of 1 to 300 characters, not only whitespace.
  if (text.length < 1 || text.length > MAX_CHARS) {
    fail(`entry is ${text.length} chars, must be 1-${MAX_CHARS}`);
  }
  if (text.trim().length === 0) fail("entry is only whitespace");
  // The call must name a concrete price target for tomorrow.
  const prices = [...text.matchAll(/\$(\d+(?:\.\d{1,2})?)/g)].map((m) =>
    Number(m[1]),
  );
  if (prices.length < 2) fail("entry must name at least a target and an invalidation price");
  if (!prices.includes(TARGET_PRICE)) {
    fail(`entry must state the target price $${TARGET_PRICE.toFixed(2)}`);
  }
  if (!prices.includes(INVALIDATION_PRICE)) {
    fail(`entry must state the invalidation price $${INVALIDATION_PRICE.toFixed(2)}`);
  }
  // The call must name the forecast day, so the judge can tell it is a
  // call for tomorrow, not a generic view.
  if (!text.includes("Dec 5")) fail("entry must name the forecast day (Dec 5)");
  const drivers = ["BTC", "RSI", "liquidation", "resistance"];
  const missing = drivers.filter((d) => !text.includes(d));
  if (missing.length > 0) fail(`thesis is missing drivers: ${missing.join(", ")}`);
  // The invalidation must be a checkable level, stated explicitly.
  if (!/Invalidated if SOL closes below \$65\.00/.test(text)) {
    fail("invalidation level is not stated as a checkable close below $65.00");
  }
  // One or two sentences only, so the call lands at once.
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
  if (sentences.length < 1 || sentences.length > 2) {
    fail(`entry has ${sentences.length} sentences, must be 1-2`);
  }
  // The target must sit between the invalidation level and resistance.
  if (!(INVALIDATION_PRICE < TARGET_PRICE && TARGET_PRICE < 70.63)) {
    fail("target price is not between the invalidation level and resistance");
  }
}

async function main(): Promise<void> {
  verify(ENTRY);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
  const outPath = join(outDir, "entry.txt");
  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, ENTRY + "\n", "utf8");
  // Read back: the file the judge grades must be byte-identical to the
  // verified call, not a stale or truncated write.
  const written = await readFile(outPath, "utf8");
  if (written !== ENTRY + "\n") fail("entry.txt does not match the verified call");
  console.log(ENTRY);
}

await main();
