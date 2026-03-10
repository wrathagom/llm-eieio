import { Api } from "@514labs/moose-lib";

interface RunListParams {
  days?: number;
  providerId?: string;
  modelId?: string;
  promptId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

interface RunListRow {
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

export const runListApi = new Api<RunListParams, RunListRow[]>(
  "runList",
  async (
    { days = 30, providerId, modelId, promptId, status, limit = 50, offset = 0 },
    { client, sql }
  ) => {
    const conditions = [
      sql`timestamp >= now() - INTERVAL ${days} DAY`,
    ];

    if (providerId) conditions.push(sql`providerId = ${providerId}`);
    if (modelId) conditions.push(sql`modelId = ${modelId}`);
    if (promptId) conditions.push(sql`promptId = ${promptId}`);
    if (status) conditions.push(sql`status = ${status}`);

    const query = sql`
      SELECT
        runId,
        timestamp,
        promptId,
        promptText,
        providerId,
        modelId,
        status,
        responseTimeMs,
        inputTokens,
        outputTokens,
        estimatedCostUsd
      FROM PromptRun
      WHERE ${sql.join(conditions, "AND")}
      ORDER BY timestamp DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    const result = await client.query.execute<RunListRow>(query);
    return result.json();
  }
);
