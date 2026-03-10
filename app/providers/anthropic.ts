import Anthropic from "@anthropic-ai/sdk";
import { ProviderAdapter, ProviderResponse } from "./types";

let _client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!_client) _client = new Anthropic();
  return _client;
}

function createAnthropicAdapter(providerId: string, modelId: string): ProviderAdapter {
  return {
    providerId,
    modelId,

    isConfigured: () => !!process.env.ANTHROPIC_API_KEY,

    async execute(prompt: string): Promise<ProviderResponse> {
      const start = Date.now();

      const message = await getClient().messages.create({
        model: modelId,
        max_tokens: 4096,
        messages: [{ role: "user", content: prompt }],
      });

      const responseTimeMs = Date.now() - start;
      const rawResponse = message.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("\n");

      return {
        rawResponse,
        responseTimeMs,
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
        turns: [
          { role: "user", content: prompt },
          { role: "assistant", content: rawResponse },
        ],
      };
    },
  };
}

export const anthropicSonnetAdapter = createAnthropicAdapter("anthropic", "claude-sonnet-4-6");
export const anthropicOpusAdapter = createAnthropicAdapter("anthropic", "claude-opus-4-6");
