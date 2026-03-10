# LLM EIEIO

A tool for tracking how major LLMs mention and recommend your product, brand, or tool. It runs a set of prompts daily against multiple LLM providers, analyzes responses for entity mentions and citations, and surfaces the results in a dashboard.

Originally built to track [Moose](https://docs.fiveonefour.com/moose) visibility by [Fiveonefour](https://www.fiveonefour.com/), but fully customizable to track any entity.

## Architecture

Built on [MooseStack](https://github.com/514-labs/moosestack) (ClickHouse + Redpanda + Temporal):

- **Backend (Moose)** — TypeScript data pipelines, consumption APIs, and a Temporal workflow that runs prompts on a daily schedule
- **Frontend (Next.js)** — Analytics dashboard consuming the Moose APIs via React Query

### Data Flow

```
Prompts (core.json)
  → LLM Providers (Anthropic, OpenAI, Google)
    → Raw responses stored in PromptRun table
      → Haiku analyzer extracts entities + citations
        → ParsedMention / ParsedCitation tables
          → 11 consumption APIs
            → Next.js dashboard
```

### LLM Providers

| Provider   | Model              | API Key Env Var      |
| ---------- | ------------------ | -------------------- |
| Anthropic  | Claude Sonnet 4.6  | `ANTHROPIC_API_KEY`  |
| Anthropic  | Claude Opus 4.6    | `ANTHROPIC_API_KEY`  |
| OpenAI     | GPT-4o             | `OPENAI_API_KEY`     |
| OpenAI     | GPT-5.4            | `OPENAI_API_KEY`     |
| Google     | Gemini 2.0 Flash   | `GOOGLE_API_KEY`     |

Only providers with a configured API key will run. You can start with just one. If `ANTHROPIC_API_KEY` is set, the project uses Claude Haiku for higher-quality extraction. If it is not set, the pipeline falls back to a built-in heuristic extractor so OpenAI-only or Google-only setups still work.

## Prerequisites

- [Node.js](https://nodejs.org/) 20.x–24.x
- [Docker](https://docs.docker.com/get-docker/) (for MooseStack infrastructure)
- At least one LLM provider API key

## Getting Started

### 1. Clone and install

```bash
git clone <repo-url>
cd llm-eieio

# Install backend dependencies
npm install

# Install frontend dependencies
cd ui
npm install
cd ..
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and add your API keys:

```env
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
GOOGLE_API_KEY=AI...
```

The Moose infrastructure settings (ClickHouse, Redpanda, etc.) use sensible defaults and typically don't need changes for local development. You can optionally put secrets in `.env.local`; it is gitignored and can override values from `.env`.

### 3. Start the Moose backend

```bash
npx moose dev
```

This starts all infrastructure containers (ClickHouse, Redpanda, Temporal, Redis) and the Moose HTTP server on `http://localhost:4000`.

### 4. Start the UI

In a separate terminal:

```bash
cd ui
npm run dev
```

The dashboard will be available at `http://localhost:3000`. It proxies API requests to the Moose backend at `localhost:4000`.

### 5. Run prompts

The workflow runs automatically daily at 8am UTC via Temporal. To trigger a run manually:

**Option A — Via Temporal (recommended):**

```bash
docker exec llm-eieio-temporal-admin-tools-1 tctl workflow start \
  --taskqueue typescript-script-queue \
  --workflow_type ScriptWorkflow \
  --workflow_id runAllPrompts-manual-$(date +%s) \
  --execution_timeout 3600 \
  --input '{"workflow_name":"runAllPrompts","execution_mode":"start"}'
```

**Option B — Via script (bypasses Temporal):**

```bash
export $(grep -v '^#' .env | xargs)
npx ts-node -r tsconfig-paths/register app/scripts/runAllPrompts.ts
```

You can also run a single provider:

```bash
npx ts-node -r tsconfig-paths/register app/scripts/runAllPrompts.ts anthropic
```

## Project Structure

```
llm-eieio/
├── app/
│   ├── index.ts              # Moose primitive exports
│   ├── ingest/
│   │   └── models.ts         # Data models (PromptRun, ParsedMention, ParsedCitation)
│   ├── apis/                 # 11 consumption APIs (visibility, mentions, runs, etc.)
│   ├── providers/            # LLM client adapters (Anthropic, OpenAI, Google)
│   ├── analyzer/             # Haiku-based entity + citation extraction
│   ├── workflows/            # Temporal workflow (daily prompt runner)
│   └── scripts/              # Manual run & backfill scripts
├── prompts/
│   └── core.json             # 20 test prompts (direct/moderate/oblique/targeted)
├── ui/                       # Next.js dashboard
│   └── src/
│       ├── app/              # Pages: dashboard, runs, mentions, compare
│       ├── components/       # Charts, layout, shared UI components
│       └── lib/              # API client, React Query hooks, types
├── moose.config.toml         # Moose framework configuration
├── .env.example              # Environment variable template
└── package.json
```

## Useful Commands

```bash
# Check workflow status
docker exec llm-eieio-temporal-admin-tools-1 tctl workflow describe -w <workflow-id>

# Query ClickHouse directly
curl -s "http://localhost:18123/" -u panda:pandapass -d "SELECT count(*) FROM local.PromptRun"

# Backfill missing analysis (re-run Haiku on runs without parsed mentions)
export $(grep -v '^#' .env | xargs)
npx ts-node -r tsconfig-paths/register app/scripts/backfillAnalysis.ts

# Clean restart Moose
npx moose clean
npx moose dev
```

## Customizing for Your Product

This tool can track LLM visibility for any product or brand. There are three things to change:

### 1. Set your target entity

In your `.env`, set the entity name that the dashboard tracks:

```env
TARGET_ENTITY=YourProduct
```

This controls the visibility API (mention rate calculations) and the dashboard labels. Defaults to "Moose" if unset.

### 2. Write your prompts

Replace `prompts/core.json` with prompts relevant to your product's space. Each prompt needs:

```json
{
  "promptId": "unique-slug",
  "text": "The question to ask each LLM",
  "category": "a-grouping-label",
  "directness": "direct|moderate|oblique",
  "authorId": "your-id",
  "authorName": "Your Name"
}
```

Tips for good prompt coverage:
- **Direct** — asks specifically about your product category ("What's the best tool for X?")
- **Moderate** — describes a problem your product solves without naming it
- **Oblique** — asks about the broader ecosystem where your product competes

### 3. Update the entity list

Edit `app/analyzer/extractMentions.ts` and update the `KNOWN_ENTITIES` map. Add your product and its competitors:

```typescript
const KNOWN_ENTITIES: Record<string, string[]> = {
  "YourProduct": ["yourproduct", "your-product", "your product co"],
  "Competitor A": ["competitor-a", "compa"],
  // ... add entities relevant to your space
};
```

This map tells the Haiku analyzer how to normalize entity names. Without it, the same tool might appear as multiple entries (e.g. "Next.js" vs "NextJS" vs "nextjs").

### 4. (Optional) Add or remove providers

To add a new provider, create a file in `app/providers/` implementing the `ProviderAdapter` interface and register it in `app/providers/index.ts`. To remove one, just don't set its API key — only providers with configured keys will run.

## Built With

- [MooseStack](https://github.com/514-labs/moosestack) — Data engineering framework (ClickHouse, Redpanda, Temporal)
- [Next.js](https://nextjs.org/) — React framework for the dashboard
- [Recharts](https://recharts.org/) — Charting library
- [TanStack Query](https://tanstack.com/query) — Data fetching & caching
- [shadcn/ui](https://ui.shadcn.com/) — UI components
