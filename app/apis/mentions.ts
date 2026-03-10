import { Api } from "@514labs/moose-lib";

interface MentionsParams {
  days?: number;
  promptId?: string;
  providerId?: string;
}

interface MentionRow {
  entityName: string;
  mentionCount: number;
  avgPosition: number;
  recommendedRate: number;
  providers: string;
}

export const mentionsApi = new Api<MentionsParams, MentionRow[]>(
  "mentions",
  async ({ days = 30, promptId, providerId }, { client, sql }) => {
    const conditions = [
      sql`timestamp >= now() - INTERVAL ${days} DAY`,
    ];

    if (promptId) {
      conditions.push(sql`promptId = ${promptId}`);
    }
    if (providerId) {
      conditions.push(sql`providerId = ${providerId}`);
    }

    const query = sql`
      SELECT
        entityName,
        count() as mentionCount,
        avg(position) as avgPosition,
        avg(recommended) as recommendedRate,
        groupUniqArray(providerId) as providers
      FROM ParsedMention
      WHERE ${sql.join(conditions, "AND")}
      GROUP BY entityName
      ORDER BY mentionCount DESC
    `;

    const result = await client.query.execute<MentionRow>(query);
    return result.json();
  }
);
