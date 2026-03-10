import { Api } from "@514labs/moose-lib";
import * as fs from "fs";
import * as path from "path";

interface PromptsParams {
  authorId?: string;
  category?: string;
}

interface PromptRow {
  promptId: string;
  text: string;
  category: string;
  directness: string;
  authorId: string;
  authorName: string;
}

function loadPrompts(): PromptRow[] {
  // Try multiple paths to handle both source and compiled locations
  const candidates = [
    path.resolve(__dirname, "../../prompts/core.json"),
    path.resolve(process.cwd(), "prompts/core.json"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, "utf-8"));
    }
  }
  return [];
}

export const promptsApi = new Api<PromptsParams, PromptRow[]>(
  "prompts",
  async ({ authorId, category }) => {
    const prompts = loadPrompts();

    let filtered = prompts;

    if (authorId) {
      filtered = filtered.filter((p) => p.authorId === authorId);
    }
    if (category) {
      filtered = filtered.filter((p) => p.category === category);
    }

    return filtered;
  }
);
