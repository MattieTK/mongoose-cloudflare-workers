# Mongoose on Cloudflare Workers

A minimal reproduction demonstrating that Mongoose 9.x works on Cloudflare Workers with the `nodejs_compat` compatibility flag.

## Key Configuration

```jsonc
// wrangler.jsonc
{
  "compatibility_date": "2025-09-15",
  "compatibility_flags": ["nodejs_compat"]
}
```

- **Mongoose 9.x** – No patches required
- **nodejs_compat** – Enables Node.js API compatibility in Workers
- **Compatibility date** – Use `2025-09-15` or later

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

Open http://localhost:8787

## Deploy

```bash
# Deploy to Cloudflare
pnpm exec wrangler deploy

# Add your MongoDB connection string as a secret
pnpm exec wrangler secret put MONGODB_URI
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
