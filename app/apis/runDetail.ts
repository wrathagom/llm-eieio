import { Api } from "@514labs/moose-lib";

interface RunDetailParams {
  runId: string;
  modelId?: string;
}

interface RunDetailRow {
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

export const runDetailApi = new Api<RunDetailParams, RunDetailRow[]>(
  "runDetail",
  async ({ runId, modelId }, { client, sql }) => {
    const conditions = [sql`runId = ${runId}`];
    if (modelId) {
      conditions.push(sql`modelId = ${modelId}`);
    }

    const query = sql`
      SELECT *
      FROM PromptRun
      WHERE ${sql.join(conditions, "AND")}
      LIMIT 1
    `;

    const result = await client.query.execute<RunDetailRow>(query);
    return result.json();
  }
);
