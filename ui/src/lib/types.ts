// API response types matching backend

export interface ConfigResponse {
  targetEntity: string;
}

export interface VisibilityRow {
  date: string;
  modelId: string;
  totalPrompts: number;
  mentionedPrompts: number;
  mentionRate: number;
  totalMentions: number;
}

export interface RunRow {
  date: string;
  totalRuns: number;
  successes: number;
  failures: number;
  timeouts: number;
}

export interface MentionRow {
  entityName: string;
  mentionCount: number;
  avgPosition: number;
  recommendedRate: number;
  providers: string;
}

export interface UsageRow {
  date: string;
  providerId: string;
  modelId: string;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCostUsd: number;
  runCount: number;
}

export interface Prompt {
  promptId: string;
  text: string;
  category: string;
  directness: string;
  authorId: string;
  authorName: string;
}

// New API types

export interface RunListRow {
  runId: string;
  timestamp: string;
  promptId: string;
  promptText: string;
  providerId: string;
  modelId: string;
  status: string;
  responseTimeMs: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
}

export interface RunDetailRow {
  runId: string;
  timestamp: string;
  promptId: string;
  promptText: string;
  promptAuthorId: string;
  providerId: string;
  modelId: string;
  status: string;
  errorMessage: string;
  rawResponse: string;
  responseTimeMs: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  turnCount: number;
  turns: string;
}

export interface RunMentionRow {
  runId: string;
  entityName: string;
  entityType: string;
  position: number;
  recommended: boolean;
  sentiment: string;
  context: string;
}

export interface RunsByPromptRow {
  runId: string;
  timestamp: string;
  providerId: string;
  modelId: string;
  status: string;
  responseTimeMs: number;
}

export interface MentionTimelineRow {
  date: string;
  entityName: string;
  mentionCount: number;
}

export interface EntityContextRow {
  runId: string;
  timestamp: string;
  promptId: string;
  providerId: string;
  modelId: string;
  position: number;
  recommended: boolean;
  sentiment: string;
  context: string;
}

export interface CitationRow {
  domain: string;
  url: string;
  citationCount: number;
  contentType: string;
  associatedPrompts: string;
}
