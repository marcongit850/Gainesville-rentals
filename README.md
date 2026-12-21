# Gainesville Rentals

Mobile-first Cloudflare Worker for Marc's Gainesville rental showings, repair requests, and admin.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for bindings, secrets, deploy steps, and media import.

```bash
npm install
npx wrangler d1 migrations apply gainesville-rentals --local
npm run dev
```

Checks:

```bash
npm run typecheck
npm test
npm run build
```
