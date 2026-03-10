# llm-eieio UI

Next.js dashboard for `llm-eieio`. It renders visibility, runs, mentions, and comparison views by calling the Moose consumption APIs through the local proxy route at `src/app/api/moose/[...path]/route.ts`.

## Development

Start the backend first from the repo root:

```bash
npx moose dev
```

Then start the UI from this directory:

```bash
npm run dev
```

Open `http://localhost:3000`.

By default the proxy targets `http://localhost:4000`. Override it with:

```bash
MOOSE_URL=http://localhost:4000
```

## Structure

- `src/app/` pages and the Moose proxy route
- `src/components/` charts, layout, shared UI, and run detail rendering
- `src/lib/` API client, hooks, and shared types

## Checks

```bash
npm run lint
npm run build
```

The UI expects the backend consumption APIs to be available; without Moose data, the pages render empty states.
