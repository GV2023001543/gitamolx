# OLX Bazaar

OLX Bazaar is a campus marketplace for GITAM students to buy and sell pre-owned
books, electronics, cycles, and other essentials.

## Development

Use Node.js 22.12 or newer and npm:

```sh
npm install
npm run dev
npm run build
npm test
npm run lint
```

## Environment

Configure the Supabase URL and publishable key as `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` for the browser. Server-side functions also
require `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Keep
`SUPABASE_SERVICE_ROLE_KEY` server-only.

Database migrations use `DATABASE_URL`. Scheduled-job authentication uses
`CRON_SECRET` and, when rotating a secret, `CRON_SECRET_PREVIOUS`.
