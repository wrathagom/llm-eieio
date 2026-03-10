import { Api } from "@514labs/moose-lib";

interface RunsParams {
  days?: number;
  providerId?: string;
}

interface RunRow {
  date: string;
  totalRuns: number;
  successes: number;
  failures: number;
  timeouts: number;
}

export const runsApi = new Api<RunsParams, RunRow[]>(
  "runs",
  async ({ days = 30, providerId }, { client, sql }) => {
    const conditions = [
      sql`timestamp >= now() - INTERVAL ${days} DAY`,
    ];

    if (providerId) {
      conditions.push(sql`providerId = ${providerId}`);
    }

    const query = sql`
      SELECT
        toDate(timestamp) as date,
        count() as totalRuns,
        countIf(status = 'success') as successes,
        countIf(status = 'error') as failures,
        countIf(status = 'timeout') as timeouts
      FROM PromptRun
      WHERE ${sql.join(conditions, "AND")}
      GROUP BY date
      ORDER BY date DESC
    `;

    const result = await client.query.execute<RunRow>(query);
    return result.json();
  }
);
