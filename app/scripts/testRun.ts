import { getConfiguredProviders } from "../providers";
import { analyzeResponse } from "../analyzer/extractMentions";
import * as fs from "fs";
import * as path from "path";

async function main() {
  // Check providers
  const providers = getConfiguredProviders();
  console.log(
    `Configured providers: ${providers.map((p) => p.providerId).join(", ") || "NONE"}`
  );

  if (providers.length === 0) {
    console.error("No API keys set. Set ANTHROPIC_API_KEY, OPENAI_API_KEY, or GOOGLE_API_KEY.");
    process.exit(1);
  }

  // Load one prompt
  const promptsPath = path.resolve(process.cwd(), "prompts/core.json");
  const prompts = JSON.parse(fs.readFileSync(promptsPath, "utf-8"));
  const testPrompt = prompts[0];
  console.log(`\nTest prompt: "${testPrompt.text}"`);

  // Call first available provider
  const provider = providers[0];
  console.log(`\nCalling ${provider.providerId} (${provider.modelId})...`);

  const result = await provider.execute(testPrompt.text);
  console.log(`Response time: ${result.responseTimeMs}ms`);
  console.log(`Tokens: ${result.inputTokens} in / ${result.outputTokens} out`);
  console.log(`Response preview: ${result.rawResponse.substring(0, 200)}...`);

  // Analyze response
  console.log(`\nAnalyzing response with Haiku...`);
  const analysis = await analyzeResponse(result.rawResponse);
  console.log(`Found ${analysis.entities.length} entities, ${analysis.citations.length} citations`);

  if (analysis.entities.length > 0) {
    console.log("\nTop entities:");
    for (const e of analysis.entities.slice(0, 5)) {
      console.log(
        `  #${e.position} ${e.entityName} (${e.entityType}) - ${e.sentiment}${e.recommended ? " [RECOMMENDED]" : ""}`
      );
    }
  }

  const moose = analysis.entities.find(
    (e) => e.entityName.toLowerCase() === "moose"
  );
  console.log(
    moose
      ? `\n✅ Moose mentioned at position ${moose.position}! Sentiment: ${moose.sentiment}`
      : "\n❌ Moose not mentioned"
  );
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
