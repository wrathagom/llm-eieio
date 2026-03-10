import { Api } from "@514labs/moose-lib";

interface EntityContextsParams {
  entityName: string;
  days?: number;
  providerId?: string;
}

interface EntityContextRow {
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

export const entityContextsApi = new Api<
  EntityContextsParams,
  EntityContextRow[]
>(
  "entityContexts",
  async ({ entityName, days = 30, providerId }, { client, sql }) => {
    const conditions = [
      sql`entityName = ${entityName}`,
      sql`timestamp >= now() - INTERVAL ${days} DAY`,
    ];

    if (providerId) conditions.push(sql`providerId = ${providerId}`);

    const query = sql`
      SELECT
        runId,
        timestamp,
        promptId,
        providerId,
        modelId,
        position,
        recommended,
        sentiment,
        context
      FROM ParsedMention
      WHERE ${sql.join(conditions, "AND")}
      ORDER BY timestamp DESC
    `;

    const result = await client.query.execute<EntityContextRow>(query);
    return result.json();
  }
);
