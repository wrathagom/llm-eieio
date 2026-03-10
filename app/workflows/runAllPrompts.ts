import { Task, Workflow } from "@514labs/moose-lib";
import { v4 as uuidv4 } from "uuid";
import { getConfiguredProviders } from "../providers";
import {
  PromptRunSchema,
  ParsedMentionSchema,
  ParsedCitationSchema,
  PromptRunPipeline,
  ParsedMentionPipeline,
  ParsedCitationPipeline,
} from "../ingest/models";
import { analyzeResponse } from "../analyzer/extractMentions";
import * as fs from "fs";
import * as path from "path";

interface PromptDef {
  promptId: string;
  text: string;
  category: string;
  directness: string;
  authorId: string;
  authorName: string;
}

// Pricing per 1M tokens (input/output)
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "claude-sonnet-4-6": { input: 3.0, output: 15.0 },
  "claude-opus-4-6": { input: 15.0, output: 75.0 },
  "gpt-4o": { input: 2.5, output: 10.0 },
  "gpt-5.4": { input: 2.5, output: 15.0 },
  "gemini-2.0-flash": { input: 0.1, output: 0.4 },
};

function estimateCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = MODEL_PRICING[modelId] ?? { input: 1.0, output: 3.0 };
  return (
    (inputTokens / 1_000_000) * pricing.input +
    (outputTokens / 1_000_000) * pricing.output
  );
}

const promptRunTable = PromptRunPipeline.table!;
const parsedMentionTable = ParsedMentionPipeline.table!;
const parsedCitationTable = ParsedCitationPipeline.table!;

interface RunInput {
  manual?: boolean;
}

// Task: run all prompts against all providers and analyze
export const runAllPromptsTask = new Task<RunInput, void>("runAllPromptsTask", {
  timeout: "30m",
  retries: 1,
  run: async (ctx) => {
    // Load prompts - try multiple paths for source vs compiled locations
    const candidates = [
      path.resolve(__dirname, "../../prompts/core.json"),
      path.resolve(process.cwd(), "prompts/core.json"),
    ];
    let promptsPath = candidates[0];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        promptsPath = p;
        break;
      }
    }
    const prompts: PromptDef[] = JSON.parse(
      fs.readFileSync(promptsPath, "utf-8")
    );

    const runId = uuidv4();
    const timestamp = new Date();
    const promptRuns: PromptRunSchema[] = [];

    const providers = getConfiguredProviders();
    if (providers.length === 0) {
      console.warn("No providers configured — set API keys in environment");
      return;
    }
    console.log(
      `Running with ${providers.length} provider(s): ${providers.map((p) => p.providerId).join(", ")}`
    );

    // Execute all prompt × provider combinations
    for (const prompt of prompts) {
      const providerResults = await Promise.allSettled(
        providers.map(async (provider) => {
          let retries = 3;
          let lastError: Error | null = null;

          while (retries > 0) {
            try {
              const result = await provider.execute(prompt.text);

              const run: PromptRunSchema = {
                runId: `${runId}-${prompt.promptId}-${provider.providerId}-${provider.modelId}`,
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
                estimatedCostUsd: estimateCost(
                  provider.modelId,
                  result.inputTokens,
                  result.outputTokens
                ),
                turnCount: 1,
                turns: JSON.stringify(result.turns),
              };

              promptRuns.push(run);
              return run;
            } catch (err) {
              lastError = err instanceof Error ? err : new Error(String(err));
              retries--;
              if (retries > 0) {
                await new Promise((r) => setTimeout(r, 2000));
              }
            }
          }

          // All retries exhausted
          const errorRun: PromptRunSchema = {
            runId: `${runId}-${prompt.promptId}-${provider.providerId}-${provider.modelId}`,
            timestamp,
            promptId: prompt.promptId,
            promptText: prompt.text,
            promptAuthorId: prompt.authorId,
            providerId: provider.providerId,
            modelId: provider.modelId,
            status: "error",
            errorMessage: lastError?.message ?? "Unknown error",
            rawResponse: "",
            responseTimeMs: 0,
            inputTokens: 0,
            outputTokens: 0,
            totalTokens: 0,
            estimatedCostUsd: 0,
            turnCount: 0,
            turns: "[]",
          };

          promptRuns.push(errorRun);
          return errorRun;
        })
      );
    }

    // Batch insert all prompt runs
    if (promptRuns.length > 0) {
      await promptRunTable.insert(promptRuns);
    }

    // Analyze successful responses (with throttling to avoid Haiku rate limits)
    const successfulRuns = promptRuns.filter(
      (r) => r.status === "success" && r.rawResponse.length > 0
    );
    const allMentions: ParsedMentionSchema[] = [];
    const allCitations: ParsedCitationSchema[] = [];

    for (const run of successfulRuns) {
      let analyzeRetries = 3;
      while (analyzeRetries > 0) {
        try {
          const analysis = await analyzeResponse(run.rawResponse);

          for (const entity of analysis.entities) {
            allMentions.push({
              runId: run.runId,
              timestamp: run.timestamp,
              promptId: run.promptId,
              providerId: run.providerId,
              modelId: run.modelId,
              entityName: entity.entityName,
              entityType: entity.entityType,
              position: entity.position,
              recommended: entity.recommended,
              sentiment: entity.sentiment,
              context: entity.context,
            });
          }

          for (const citation of analysis.citations) {
            allCitations.push({
              runId: run.runId,
              timestamp: run.timestamp,
              promptId: run.promptId,
              providerId: run.providerId,
              modelId: run.modelId,
              url: citation.url,
              domain: citation.domain,
              contentType: citation.contentType,
              anchorText: citation.anchorText,
            });
          }

          // Throttle between analysis calls to avoid 529 overloaded errors
          await new Promise((r) => setTimeout(r, 500));
          break;
        } catch (err) {
          analyzeRetries--;
          const msg = err instanceof Error ? err.message : String(err);
          if (analyzeRetries > 0 && (msg.includes("overloaded") || msg.includes("529") || msg.includes("rate"))) {
            console.warn(`Analysis rate-limited for ${run.runId}, retrying in 5s (${analyzeRetries} left)`);
            await new Promise((r) => setTimeout(r, 5000));
          } else {
            console.error(`Analysis failed for run ${run.runId}:`, msg);
            break;
          }
        }
      }
    }

    // Batch insert parsed results
    if (allMentions.length > 0) {
      await parsedMentionTable.insert(allMentions);
    }
    if (allCitations.length > 0) {
      await parsedCitationTable.insert(allCitations);
    }

    console.log(
      `Completed run ${runId}: ${promptRuns.length} prompt runs, ${allMentions.length} mentions, ${allCitations.length} citations`
    );
  },
});

// Schedule daily at 3am ET (8am UTC)
export const runAllPromptsWorkflow = new Workflow("runAllPrompts", {
  startingTask: runAllPromptsTask,
  schedule: "0 8 * * *",
  retries: 1,
  timeout: "1h",
});
