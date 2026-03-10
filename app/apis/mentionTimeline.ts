import { Api } from "@514labs/moose-lib";

interface MentionTimelineParams {
  days?: number;
  entityName?: string;
  providerId?: string;
  modelId?: string;
}

interface MentionTimelineRow {
  date: string;
  entityName: string;
  mentionCount: number;
}

export const mentionTimelineApi = new Api<
  MentionTimelineParams,
  MentionTimelineRow[]
>(
  "mentionTimeline",
  async ({ days = 30, entityName, providerId, modelId }, { client, sql }) => {
    const conditions = [
      sql`timestamp >= now() - INTERVAL ${days} DAY`,
    ];

    if (entityName) conditions.push(sql`entityName = ${entityName}`);
    if (providerId) conditions.push(sql`providerId = ${providerId}`);
    if (modelId) conditions.push(sql`modelId = ${modelId}`);

    const query = sql`
      SELECT
        toDate(timestamp) as date,
        entityName,
        count() as mentionCount
      FROM ParsedMention
      WHERE ${sql.join(conditions, "AND")}
      GROUP BY date, entityName
      ORDER BY date ASC, mentionCount DESC
    `;

    const result = await client.query.execute<MentionTimelineRow>(query);
    return result.json();
  }
);
