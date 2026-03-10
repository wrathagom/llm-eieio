import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";
import { ProviderAdapter, ProviderResponse } from "./types";

let _model: GenerativeModel | null = null;
function getModel(): GenerativeModel {
  if (!_model) {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY ?? "");
    _model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
  }
  return _model;
}

export const googleAdapter: ProviderAdapter = {
  providerId: "google",
  modelId: "gemini-2.0-flash",

  isConfigured: () => !!process.env.GOOGLE_API_KEY,

  async execute(prompt: string): Promise<ProviderResponse> {
    const model = getModel();

    const start = Date.now();

    const result = await model.generateContent(prompt);
    const response = result.response;

    const responseTimeMs = Date.now() - start;
    const rawResponse = response.text();
    const usage = response.usageMetadata;

    return {
      rawResponse,
      responseTimeMs,
      inputTokens: usage?.promptTokenCount ?? 0,
      outputTokens: usage?.candidatesTokenCount ?? 0,
      turns: [
        { role: "user", content: prompt },
        { role: "assistant", content: rawResponse },
      ],
    };
  },
};
