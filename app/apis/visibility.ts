import { Api } from "@514labs/moose-lib";

interface VisibilityParams {
  days?: number;
  providerId?: string;
  modelId?: string;
  entityName?: string;
}

interface VisibilityRow {
  date: string;
  modelId: string;
  totalPrompts: number;
  mentionedPrompts: number;
  mentionRate: number;
  totalMentions: number;
}

export const visibilityApi = new Api<VisibilityParams, VisibilityRow[]>(
  "visibility",
  async ({ days = 30, providerId, modelId, entityName = process.env.TARGET_ENTITY || "Moose" }, { client, sql }) => {
    const runConditions = [
      sql`r.status = 'success'`,
      sql`r.timestamp >= now() - INTERVAL ${days} DAY`,
    ];

    if (providerId) {
      runConditions.push(sql`r.providerId = ${providerId}`);
    }
    if (modelId) {
      runConditions.push(sql`r.modelId = ${modelId}`);
    }

    const query = sql`
      SELECT
        toDate(r.timestamp) as date,
        r.modelId as modelId,
        count(DISTINCT r.runId) as totalPrompts,
        count(DISTINCT if(m.entityName = ${entityName}, r.runId, NULL)) as mentionedPrompts,
        round(mentionedPrompts / totalPrompts * 100, 1) as mentionRate,
        countIf(m.entityName = ${entityName}) as totalMentions
      FROM PromptRun as r
      LEFT JOIN ParsedMention as m ON r.runId = m.runId
      WHERE ${sql.join(runConditions, "AND")}
      GROUP BY date, modelId
      ORDER BY date DESC
    `;

    const result = await client.query.execute<VisibilityRow>(query);
    return result.json();
  }
);
