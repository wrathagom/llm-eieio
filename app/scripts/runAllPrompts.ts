/**
 * Manual run script — executes the full pipeline:
 * 1. Load prompts from core.json
 * 2. Call each configured provider with each prompt
 * 3. Analyze responses with Haiku
 * 4. POST results to Moose ingest APIs
 *
 * Usage: npx ts-node app/scripts/runAllPrompts.ts
 */
import { getConfiguredProviders } from "../providers";
import { analyzeResponse } from "../analyzer/extractMentions";
import * as fs from "fs";
import * as path from "path";
import { v4 as uuidv4 } from "uuid";

const MOOSE_BASE = process.env.MOOSE_URL ?? "http://localhost:4000";

interface PromptDef {
  promptId: string;
  text: string;
  category: string;
  directness: string;
  authorId: string;
  authorName: string;
}

const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "claude-sonnet-4-6": { input: 3.0, output: 15.0 },
  "claude-opus-4-6": { input: 15.0, output: 75.0 },
  "gpt-4o": { input: 2.5, output: 10.0 },
  "gpt-5.4": { input: 2.5, output: 15.0 },
  "gemini-2.0-flash": { input: 0.1, output: 0.4 },
};

function estimateCost(modelId: string, inputTokens: number, outputTokens: number): number {
  const pricing = MODEL_PRICING[modelId] ?? { input: 1.0, output: 3.0 };
  return (inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output;
}

async function ingest(endpoint: string, data: any) {
  const res = await fetch(`${MOOSE_BASE}/ingest/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`  Failed to ingest to ${endpoint}: ${res.status} ${text}`);
  }
}

async function main() {
  const filter = process.argv[2] ?? null;
  let providers = getConfiguredProviders();
  if (filter) {
    providers = providers.filter((p) => p.providerId === filter || p.modelId === filter);
  }
  console.log(`Providers: ${providers.map((p) => `${p.providerId}/${p.modelId}`).join(", ") || "NONE"}`);
  if (providers.length === 0) {
    console.error("No matching providers. Available:", getConfiguredProviders().map((p) => p.providerId).join(", "));
    process.exit(1);
  }

  const promptsPath = path.resolve(process.cwd(), "prompts/core.json");
  const prompts: PromptDef[] = JSON.parse(fs.readFileSync(promptsPath, "utf-8"));
  console.log(`Loaded ${prompts.length} prompts\n`);

  const runId = uuidv4();
  const timestamp = new Date().toISOString();
  let totalRuns = 0;
  let totalMentions = 0;
  let totalCitations = 0;

  for (const prompt of prompts) {
    for (const provider of providers) {
      const promptRunId = `${runId}-${prompt.promptId}-${provider.providerId}-${provider.modelId}`;
      console.log(`[${provider.providerId}] "${prompt.text.substring(0, 60)}..."`);

      let retries = 3;
      let lastError: Error | null = null;

      while (retries > 0) {
        try {
          const result = await provider.execute(prompt.text);
          const run = {
            runId: promptRunId,
            timestamp,
            promptId: prompt.promptId,
            promptText: prompt.text,
            promptAuthorId: prompt.authorId,
            providerId: provider.providerId,
            modelId: provider.modelId,
            status: "success",
            errorMessage: "",
            rawResponse: result.rawResponse,
            responseTimeMs: result.responseTimeMs,
            inputTokens: result.inputTokens,
            outputTokens: result.outputTokens,
            totalTokens: result.inputTokens + result.outputTokens,
            estimatedCostUsd: estimateCost(provider.modelId, result.inputTokens, result.outputTokens),
            turnCount: 1,
            turns: JSON.stringify(result.turns),
          };

          await ingest("PromptRun", run);
          totalRuns++;
          console.log(`  ✓ ${result.responseTimeMs}ms, ${result.inputTokens}+${result.outputTokens} tokens`);

          // Analyze (with retry for rate limits)
          let analyzeRetries = 3;
          while (analyzeRetries > 0) {
            try {
              const analysis = await analyzeResponse(result.rawResponse);
              for (const entity of analysis.entities) {
                await ingest("ParsedMention", {
                  runId: promptRunId,
                  timestamp,
                  promptId: prompt.promptId,
                  providerId: provider.providerId,
                  modelId: provider.modelId,
                  ...entity,
                });
                totalMentions++;
              }
              for (const citation of analysis.citations) {
                await ingest("ParsedCitation", {
                  runId: promptRunId,
                  timestamp,
                  promptId: prompt.promptId,
                  providerId: provider.providerId,
                  modelId: provider.modelId,
                  ...citation,
                });
                totalCitations++;
              }
              const moose = analysis.entities.find((e) => e.entityName.toLowerCase() === "moose");
              console.log(
                `  Analysis: ${analysis.entities.length} entities, ${analysis.citations.length} citations${moose ? ` | Moose @ #${moose.position}` : ""}`
              );
              await new Promise((r) => setTimeout(r, 500));
              break;
            } catch (err) {
              analyzeRetries--;
              const msg = err instanceof Error ? err.message : String(err);
              if (analyzeRetries > 0 && (msg.includes("overloaded") || msg.includes("529") || msg.includes("rate"))) {
                console.log(`  Analysis rate-limited, retrying in 5s (${analyzeRetries} left)`);
                await new Promise((r) => setTimeout(r, 5000));
              } else {
                console.error(`  Analysis failed:`, msg);
                break;
              }
            }
          }

          break; // success, no more retries
        } catch (err) {
          lastError = err instanceof Error ? err : new Error(String(err));
          retries--;
          if (retries > 0) {
            console.log(`  Retry (${retries} left): ${lastError.message}`);
            await new Promise((r) => setTimeout(r, 2000));
          }
        }
      }

      if (retries === 0 && lastError) {
        console.error(`  ✗ Failed: ${lastError.message}`);
        await ingest("PromptRun", {
          runId: promptRunId,
          timestamp,
          promptId: prompt.promptId,
          promptText: prompt.text,
          promptAuthorId: prompt.authorId,
          providerId: provider.providerId,
          modelId: provider.modelId,
          status: "error",
          errorMessage: lastError.message,
          rawResponse: "",
          responseTimeMs: 0,
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          estimatedCostUsd: 0,
          turnCount: 0,
          turns: "[]",
        });
        totalRuns++;
      }
    }
  }

  console.log(`\nDone! ${totalRuns} runs, ${totalMentions} mentions, ${totalCitations} citations`);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
