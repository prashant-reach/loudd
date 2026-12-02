import { config } from "dotenv";
config({ path: ".env.local" });

import { ingestAll } from "../agents/research-ingester";
import { freshUnconsumedSignals, recentSignalsBySource } from "../lib/persistence/research-signals";

(async () => {
  console.log("Running research ingestion (RSS + Reddit + YouTube)...\n");
  const report = await ingestAll();
  console.log("Ingest report:");
  console.log(JSON.stringify(report, null, 2));

  console.log("\nSignals by source (DB):");
  const bySource = await recentSignalsBySource();
  for (const r of bySource.sort((a, b) => b.count - a.count)) {
    console.log(`  ${r.source.padEnd(50)} ${String(r.count).padStart(4)}`);
  }

  console.log("\nSample fresh signals (DB):");
  const sample = await freshUnconsumedSignals(10);
  for (const s of sample) {
    console.log(`  [${s.source}] ${s.title.slice(0, 80)}`);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
