import Anthropic from "@anthropic-ai/sdk";

export interface ExtractedEntity {
  entityName: string;
  entityType: string;
  position: number;
  recommended: boolean;
  sentiment: string;
  context: string;
}

export interface ExtractedCitation {
  url: string;
  domain: string;
  contentType: string;
  anchorText: string;
}

export interface AnalysisResult {
  entities: ExtractedEntity[];
  citations: ExtractedCitation[];
}

// Canonical entity list — Haiku will normalize mentions to these names when possible.
// Add new entries as you discover fragmentation in the data.
const KNOWN_ENTITIES: Record<string, string[]> = {
  // name → aliases
  "ClickHouse": ["clickhouse", "clickhouse-js", "@clickhouse/client", "clickhouse-connect", "ClickHouse Cloud"],
  "Moose": ["moose", "moosestack", "moose stack", "moose by 514", "moose by 514.systems", "moosejs"],
  "Kafka": ["apache kafka", "confluent kafka", "kafka streams"],
  "Redpanda": ["redpanda"],
  "Flink": ["apache flink"],
  "Spark": ["apache spark", "pyspark"],
  "dbt": ["dbt-core", "dbt-clickhouse"],
  "Tinybird": ["tinybird"],
  "Materialize": ["materialize"],
  "RisingWave": ["risingwave"],
  "Cube": ["cube.js", "cubejs", "cube.dev"],
  "Grafana": ["grafana"],
  "Superset": ["apache superset"],
  "Metabase": ["metabase"],
  "PostHog": ["posthog"],
  "Mixpanel": ["mixpanel"],
  "Amplitude": ["amplitude"],
  "Segment": ["segment", "twilio segment"],
  "Fivetran": ["fivetran"],
  "Airbyte": ["airbyte"],
  "Temporal": ["temporal", "temporal.io"],
  "Prisma": ["prisma"],
  "Drizzle": ["drizzle", "drizzle-orm"],
  "TypeORM": ["typeorm"],
  "Next.js": ["nextjs", "next.js"],
  "Express": ["express", "express.js"],
  "Fastify": ["fastify"],
  "Node.js": ["node", "node.js", "nodejs"],
  "TypeScript": ["typescript"],
  "Python": ["python"],
  "Go": ["golang"],
  "Rust": ["rust"],
  "PostgreSQL": ["postgres", "postgresql"],
  "MySQL": ["mysql"],
  "MongoDB": ["mongodb", "mongo"],
  "Redis": ["redis"],
  "Elasticsearch": ["elasticsearch", "elastic"],
  "DuckDB": ["duckdb"],
  "BigQuery": ["bigquery", "google bigquery"],
  "Snowflake": ["snowflake"],
  "Databricks": ["databricks"],
  "AWS": ["amazon web services"],
  "Kinesis": ["amazon kinesis", "aws kinesis"],
  "Rockset": ["rockset"],
  "Druid": ["apache druid"],
  "Pinot": ["apache pinot"],
  "StarRocks": ["starrocks"],
  "DorisDB": ["apache doris", "dorisdb"],
  "Bytewax": ["bytewax"],
  "Benthos": ["benthos"],
  "Vector": ["vector"],
  "Fiveonefour": ["514", "514.systems", "fiveonefour"],
};

function buildCanonicalList(): string {
  return Object.entries(KNOWN_ENTITIES)
    .map(([name, aliases]) => `- "${name}" (also: ${aliases.join(", ")})`)
    .join("\n");
}

const EXTRACTION_PROMPT = `You are analyzing an LLM response to extract structured data about tool/framework mentions and source citations.

## Known Entities

When you encounter any of these entities (or their aliases/variations), use the canonical name listed:

${buildCanonicalList()}

If an entity is not in this list, use its most common/official name. Do NOT split sub-libraries into separate entities from their parent — e.g. "dbt-clickhouse" should map to "dbt", "@clickhouse/client" should map to "ClickHouse".

## Extraction Instructions

Given the following response to a developer question, extract:

1. **Entities**: Every tool, framework, library, database, platform, or company mentioned.
   For each entity provide:
   - entityName: the canonical name (from the list above if applicable, otherwise the official name)
   - entityType: one of "tool", "framework", "library", "database", "platform", "company"
   - position: order of first mention (1 = first mentioned, 2 = second, etc.)
   - recommended: true if the response explicitly recommends it as a solution
   - sentiment: "positive", "neutral", or "negative"
   - context: the sentence or phrase where it first appears

   IMPORTANT: Only one entry per entity. If "ClickHouse" appears 5 times, return it once with the position of its first mention.

2. **Citations**: Every URL or source reference.
   For each citation provide:
   - url: the full URL (or "" if no URL given)
   - domain: the domain name (e.g. "github.com", "docs.moosejs.com")
   - contentType: one of "blog", "docs", "github", "stackoverflow", "video", "other"
   - anchorText: how the source was described in context

Return ONLY valid JSON in this exact format, no other text:
{
  "entities": [...],
  "citations": [...]
}

If there are no entities or citations, return empty arrays.`;

let _client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!_client) _client = new Anthropic();
  return _client;
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function inferContentType(url: string, domain: string): string {
  if (domain === "github.com") return "github";
  if (domain.includes("stackoverflow.com") || domain.includes("stackexchange.com")) {
    return "stackoverflow";
  }
  if (domain.includes("youtube.com") || domain === "youtu.be" || domain.includes("vimeo.com")) {
    return "video";
  }
  if (
    domain.startsWith("docs.") ||
    url.includes("/docs") ||
    url.includes("/documentation") ||
    domain.includes("readthedocs")
  ) {
    return "docs";
  }
  if (domain) return "blog";
  return "other";
}

function extractSentence(text: string, matchIndex: number, matchLength: number): string {
  const before = text.slice(0, matchIndex);
  const after = text.slice(matchIndex + matchLength);
  const sentenceStart = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf("\n")
  );
  const relativeEnd = [
    after.indexOf("."),
    after.indexOf("!"),
    after.indexOf("?"),
    after.indexOf("\n"),
  ]
    .filter((idx) => idx >= 0)
    .sort((a, b) => a - b)[0];
  const sentenceEnd =
    relativeEnd === undefined ? text.length : matchIndex + matchLength + relativeEnd + 1;
  return text.slice(sentenceStart + 1, sentenceEnd).trim();
}

function fallbackAnalyzeResponse(responseText: string): AnalysisResult {
  const entities: ExtractedEntity[] = [];
  const citations: ExtractedCitation[] = [];
  const seenEntities = new Set<string>();
  const seenCitations = new Set<string>();
  const firstMentionMatches: Array<{
    entityName: string;
    matchIndex: number;
    matchText: string;
  }> = [];

  for (const [entityName, aliases] of Object.entries(KNOWN_ENTITIES)) {
    const candidates = [entityName, ...aliases].sort((a, b) => b.length - a.length);
    let earliestMatch: { index: number; text: string } | undefined;

    for (const candidate of candidates) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(`(^|[^A-Za-z0-9])(${escaped})(?=$|[^A-Za-z0-9])`, "i");
      const match = responseText.match(pattern);
      if (!match || match.index === undefined) continue;

      const candidateIndex = match.index + match[1].length;
      if (!earliestMatch || candidateIndex < earliestMatch.index) {
        earliestMatch = { index: candidateIndex, text: match[2] };
      }
    }

    if (!earliestMatch) continue;
    firstMentionMatches.push({
      entityName,
      matchIndex: earliestMatch.index,
      matchText: earliestMatch.text,
    });
  }

  firstMentionMatches
    .sort((a, b) => a.matchIndex - b.matchIndex)
    .forEach((match, idx) => {
      if (seenEntities.has(match.entityName)) return;
      seenEntities.add(match.entityName);

      const context = extractSentence(responseText, match.matchIndex, match.matchText.length);
      const loweredContext = context.toLowerCase();
      entities.push({
        entityName: match.entityName,
        entityType: "tool",
        position: idx + 1,
        recommended:
          /recommend|best|prefer|strong choice|good fit|worth considering/.test(loweredContext),
        sentiment: /avoid|poor|bad|not recommended|weak/.test(loweredContext)
          ? "negative"
          : /recommend|best|great|strong|good fit|excellent/.test(loweredContext)
            ? "positive"
            : "neutral",
        context,
      });
    });

  const urlMatches = responseText.match(/https?:\/\/[^\s)<>\]]+/g) ?? [];
  for (const rawUrl of urlMatches) {
    const url = rawUrl.replace(/[),.;]+$/, "");
    if (seenCitations.has(url)) continue;
    seenCitations.add(url);

    const domain = extractDomain(url);
    citations.push({
      url,
      domain,
      contentType: inferContentType(url, domain),
      anchorText: domain || url,
    });
  }

  return { entities, citations };
}

export async function analyzeResponse(
  responseText: string
): Promise<AnalysisResult> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return fallbackAnalyzeResponse(responseText);
  }

  const message = await getClient().messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `${EXTRACTION_PROMPT}\n\n---\n\nRESPONSE TO ANALYZE:\n${responseText}`,
      },
    ],
  });

  const content = message.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");

  // Extract JSON from the response (handle markdown code blocks)
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return { entities: [], citations: [] };
  }

  const parsed = JSON.parse(jsonMatch[0]) as AnalysisResult;
  return {
    entities: parsed.entities ?? [],
    citations: parsed.citations ?? [],
  };
}
