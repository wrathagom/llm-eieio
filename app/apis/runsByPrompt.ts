import { Api } from "@514labs/moose-lib";

interface RunsByPromptParams {
  promptId: string;
  days?: number;
}

interface RunsByPromptRow {
  runId: string;
  timestamp: string;
  providerId: string;
  modelId: string;
  status: string;
  responseTimeMs: number;
}

export const runsByPromptApi = new Api<RunsByPromptParams, RunsByPromptRow[]>(
  "runsByPrompt",
  async ({ promptId, days = 30 }, { client, sql }) => {
    const query = sql`
      SELECT
        runId,
        timestamp,
        providerId,
        modelId,
        status,
        responseTimeMs
      FROM PromptRun
      WHERE promptId = ${promptId}
        AND timestamp >= now() - INTERVAL ${days} DAY
      ORDER BY timestamp DESC
    `;

    const result = await client.query.execute<RunsByPromptRow>(query);
    return result.json();
  }
);
