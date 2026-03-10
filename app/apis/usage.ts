import { Api } from "@514labs/moose-lib";

interface UsageParams {
  days?: number;
  providerId?: string;
  modelId?: string;
}

interface UsageRow {
  date: string;
  providerId: string;
  modelId: string;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCostUsd: number;
  runCount: number;
}

export const usageApi = new Api<UsageParams, UsageRow[]>(
  "usage",
  async ({ days = 30, providerId, modelId }, { client, sql }) => {
    const conditions = [
      sql`timestamp >= now() - INTERVAL ${days} DAY`,
      sql`status = 'success'`,
    ];

    if (providerId) {
      conditions.push(sql`providerId = ${providerId}`);
    }
    if (modelId) {
      conditions.push(sql`modelId = ${modelId}`);
    }

    const query = sql`
      SELECT
        toDate(timestamp) as date,
        providerId,
        modelId,
        sum(inputTokens) as totalInputTokens,
        sum(outputTokens) as totalOutputTokens,
        sum(estimatedCostUsd) as totalCostUsd,
        count() as runCount
      FROM PromptRun
      WHERE ${sql.join(conditions, "AND")}
      GROUP BY date, providerId, modelId
      ORDER BY date DESC
    `;

    const result = await client.query.execute<UsageRow>(query);
    return result.json();
  }
);
