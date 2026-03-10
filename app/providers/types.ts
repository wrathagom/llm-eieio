export interface ProviderResponse {
  rawResponse: string;
  responseTimeMs: number;
  inputTokens: number;
  outputTokens: number;
  turns: Array<{ role: string; content: string }>;
}

export interface ProviderAdapter {
  providerId: string;
  modelId: string;
  isConfigured(): boolean;
  execute(prompt: string): Promise<ProviderResponse>;
}
