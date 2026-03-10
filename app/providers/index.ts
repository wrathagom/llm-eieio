import { ProviderAdapter } from "./types";
import { anthropicSonnetAdapter, anthropicOpusAdapter } from "./anthropic";
import { openaiGpt4oAdapter, openaiGpt54Adapter } from "./openai";
import { googleAdapter } from "./google";

const allProviders: ProviderAdapter[] = [
  anthropicSonnetAdapter,
  anthropicOpusAdapter,
  openaiGpt4oAdapter,
  openaiGpt54Adapter,
  googleAdapter,
];

export function getConfiguredProviders(): ProviderAdapter[] {
  return allProviders.filter((p) => p.isConfigured());
}

export { ProviderAdapter, ProviderResponse } from "./types";
