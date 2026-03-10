import { Api } from "@514labs/moose-lib";

interface RunMentionsParams {
  runId: string;
  modelId?: string;
}

interface RunMentionRow {
  runId: string;
  entityName: string;
  entityType: string;
  position: number;
  recommended: boolean;
  sentiment: string;
  context: string;
}

export const runMentionsApi = new Api<RunMentionsParams, RunMentionRow[]>(
  "runMentions",
  async ({ runId, modelId }, { client, sql }) => {
    const conditions = [sql`runId = ${runId}`];
    if (modelId) {
      conditions.push(sql`modelId = ${modelId}`);
    }

    const query = sql`
      SELECT
        runId,
        entityName,
        entityType,
        position,
        recommended,
        sentiment,
        context
      FROM ParsedMention
      WHERE ${sql.join(conditions, "AND")}
      ORDER BY position ASC
    `;

    const result = await client.query.execute<RunMentionRow>(query);
    return result.json();
  }
);
