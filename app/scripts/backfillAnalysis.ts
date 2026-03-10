/**
 * Backfill script — re-analyzes PromptRun records that are missing ParsedMention data.
 * Queries ClickHouse for runs without mentions, runs Haiku analysis, POSTs results.
 *
 * Usage: npx ts-node -r tsconfig-paths/register app/scripts/backfillAnalysis.ts
 */
import { analyzeResponse } from "../analyzer/extractMentions";

const MOOSE_BASE = process.env.MOOSE_URL ?? "http://localhost:4000";
const CH_BASE = "http://localhost:18123";
const CH_AUTH = { user: "panda", password: "pandapass" };

async function chQuery(sql: string): Promise<string> {
  const res = await fetch(`${CH_BASE}/?user=${CH_AUTH.user}&password=${CH_AUTH.password}`, {
    method: "POST",
    body: sql,
  });
  return res.text();
}

async function ingest(endpoint: string, data: any) {
  const res = await fetch(`${MOOSE_BASE}/ingest/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    console.error(`  Failed to ingest ${endpoint}: ${res.status} ${await res.text()}`);
  }
}

async function main() {
  // Find successful runs that have no parsed mentions
  const sql = `
    SELECT runId, timestamp, promptId, providerId, modelId, rawResponse
    FROM local.PromptRun
    WHERE status = 'success'
      AND runId NOT IN (SELECT DISTINCT runId FROM local.ParsedMention)
    ORDER BY timestamp DESC
    FORMAT JSONEachRow
  `;

  const raw = await chQuery(sql);
  if (!raw.trim()) {
    console.log("No runs missing analysis. All caught up!");
    return;
  }

  const runs = raw.trim().split("\n").map((line) => JSON.parse(line));
  console.log(`Found ${runs.length} runs missing analysis\n`);

  let totalMentions = 0;
  let totalCitations = 0;
  let failures = 0;

  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    console.log(`[${i + 1}/${runs.length}] ${run.providerId}/${run.modelId} — ${run.promptId}`);

    let retries = 3;
    while (retries > 0) {
      try {
        const analysis = await analyzeResponse(run.rawResponse);

        // Convert ClickHouse timestamp to ISO format for Moose ingest
        const ts = run.timestamp.includes("T") ? run.timestamp : run.timestamp.replace(" ", "T") + "Z";

        for (const entity of analysis.entities) {
          await ingest("ParsedMention", {
            runId: run.runId,
            timestamp: ts,
            promptId: run.promptId,
            providerId: run.providerId,
            modelId: run.modelId,
            ...entity,
          });
          totalMentions++;
        }

        for (const citation of analysis.citations) {
          await ingest("ParsedCitation", {
            runId: run.runId,
            timestamp: ts,
            promptId: run.promptId,
            providerId: run.providerId,
            modelId: run.modelId,
            ...citation,
          });
          totalCitations++;
        }

        console.log(`  ✓ ${analysis.entities.length} entities, ${analysis.citations.length} citations`);
        // Throttle to avoid 529 overloaded
        await new Promise((r) => setTimeout(r, 500));
        break;
      } catch (err) {
        retries--;
        const msg = err instanceof Error ? err.message : String(err);
        if (retries > 0 && (msg.includes("overloaded") || msg.includes("529") || msg.includes("rate"))) {
          console.log(`  Rate-limited, retrying in 5s (${retries} left)`);
          await new Promise((r) => setTimeout(r, 5000));
        } else {
          console.error(`  ✗ Failed: ${msg}`);
          failures++;
          break;
        }
      }
    }
  }

  console.log(`\nDone! ${totalMentions} mentions, ${totalCitations} citations, ${failures} failures`);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
