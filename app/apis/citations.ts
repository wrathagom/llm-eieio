import { Api } from "@514labs/moose-lib";

interface CitationsParams {
  days?: number;
  domain?: string;
  contentType?: string;
}

interface CitationRow {
  domain: string;
  url: string;
  citationCount: number;
  contentType: string;
  associatedPrompts: string;
}

export const citationsApi = new Api<CitationsParams, CitationRow[]>(
  "citations",
  async ({ days = 30, domain, contentType }, { client, sql }) => {
    const conditions = [
      sql`timestamp >= now() - INTERVAL ${days} DAY`,
    ];

    if (domain) {
      conditions.push(sql`domain = ${domain}`);
    }
    if (contentType) {
      conditions.push(sql`contentType = ${contentType}`);
    }

    const query = sql`
      SELECT
        domain,
        url,
        count() as citationCount,
        any(contentType) as contentType,
        groupUniqArray(promptId) as associatedPrompts
      FROM ParsedCitation
      WHERE ${sql.join(conditions, "AND")}
      GROUP BY domain, url
      ORDER BY citationCount DESC
    `;

    const result = await client.query.execute<CitationRow>(query);
    return result.json();
  }
);
