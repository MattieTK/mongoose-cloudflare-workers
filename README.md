# Mongoose on Cloudflare Workers

A minimal reproduction demonstrating that Mongoose 9.x works on Cloudflare Workers with the `nodejs_compat` compatibility flag.

## Key Configuration

```ts
// cloudflare.config.ts
export default defineConfig({
  worker: {
    compatibilityDate: '2025-09-15',
    compatibilityFlags: ['nodejs_compat'],
    // ...
  },
});
```

- **Mongoose 9.x** – No patches required
- **nodejs_compat** – Enables Node.js API compatibility in Workers
- **Compatibility date** – Use `2025-09-15` or later
- **Vite dev server** – `vite.config.mts` includes a small resolver so `tr46` (a MongoDB driver dependency) gets the `punycode` npm package for `require("punycode/")` during `cf dev`. Production builds don't need it.

## Quick Start

```bash
# Install dependencies
pnpm install

# Create .dev.vars with your MongoDB URI
cp .dev.vars.example .dev.vars
# Edit .dev.vars and add your connection string

# Run locally
pnpm dev
```

Open http://localhost:5173

## Deploy

```bash
# Deploy to Cloudflare
pnpm run deploy

# Add your MongoDB connection string as a secret
pnpm exec cf workers secrets update MONGODB_URI --worker mongodb-mongoose-workers
```

## What This Demonstrates

- Mongoose connecting to MongoDB Atlas from a Cloudflare Worker
- Full CRUD operations (create, read, update, delete)
- Query logging displayed in a sidebar UI

## Architecture Notes

- **Connection per request** – Each request creates a new Mongoose connection. Workers cannot maintain persistent connections across requests due to I/O context isolation.
- **Connection options** – Uses `maxPoolSize: 1` and short timeouts suitable for serverless.

## Project Structure

```
src/
├── index.ts              # Worker entry point (Hono)
├── db/
│   ├── connection.ts     # Mongoose connection helper
│   └── models/todo.ts    # Todo model
├── routes/
│   ├── api.ts            # REST API endpoints
│   └── ui.ts             # HTML UI with query sidebar
└── lib/
    └── query-logger.ts   # Tracks queries for display
```
