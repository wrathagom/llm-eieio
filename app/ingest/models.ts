import { Key, DateTime, IngestPipeline } from "@514labs/moose-lib";

// PromptRun — raw observation: prompt + provider + response
export interface PromptRunSchema {
  runId: Key<string>;
  timestamp: DateTime;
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

export const PromptRunPipeline = new IngestPipeline<PromptRunSchema>(
  "PromptRun",
  {
    ingestApi: true,
    stream: true,
    table: true,
  }
);

// ParsedMention — extracted entity mentions per response
export interface ParsedMentionSchema {
  runId: Key<string>;
  timestamp: DateTime;
  promptId: string;
  providerId: string;
  modelId: string;
  entityName: string;
  entityType: string;
  position: number;
  recommended: boolean;
  sentiment: string;
  context: string;
}

export const ParsedMentionPipeline = new IngestPipeline<ParsedMentionSchema>(
  "ParsedMention",
  {
    ingestApi: true,
    stream: true,
    table: true,
  }
);

// ParsedCitation — extracted source citations per response
export interface ParsedCitationSchema {
  runId: Key<string>;
  timestamp: DateTime;
  promptId: string;
  providerId: string;
  modelId: string;
  url: string;
  domain: string;
  contentType: string;
  anchorText: string;
}

export const ParsedCitationPipeline = new IngestPipeline<ParsedCitationSchema>(
  "ParsedCitation",
  {
    ingestApi: true,
    stream: true,
    table: true,
  }
);
