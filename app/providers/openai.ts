import OpenAI from "openai";
import { ProviderAdapter, ProviderResponse } from "./types";

let _client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!_client) _client = new OpenAI();
  return _client;
}

function createOpenAIAdapter(providerId: string, modelId: string): ProviderAdapter {
  return {
    providerId,
    modelId,

    isConfigured: () => !!process.env.OPENAI_API_KEY,

    async execute(prompt: string): Promise<ProviderResponse> {
      const start = Date.now();

      // GPT-5+ uses max_completion_tokens; older models use max_tokens
      const tokenParam = modelId.startsWith("gpt-5")
        ? { max_completion_tokens: 16384 }
        : { max_tokens: 4096 };

      const completion = await getClient().chat.completions.create({
        model: modelId,
        ...tokenParam,
        messages: [{ role: "user", content: prompt }],
      });

      const responseTimeMs = Date.now() - start;
      const choice = completion.choices[0];
      const rawResponse = choice?.message?.content ?? "";

      if (!rawResponse && choice?.finish_reason === "length") {
        console.warn(
          `[${modelId}] Response truncated at token limit (finish_reason=length), content was null`
        );
      }

      return {
        rawResponse,
        responseTimeMs,
        inputTokens: completion.usage?.prompt_tokens ?? 0,
        outputTokens: completion.usage?.completion_tokens ?? 0,
        turns: [
          { role: "user", content: prompt },
          { role: "assistant", content: rawResponse },
        ],
      };
    },
  };
}

export const openaiGpt4oAdapter = createOpenAIAdapter("openai", "gpt-4o");
export const openaiGpt54Adapter = createOpenAIAdapter("openai", "gpt-5.4");
