# Gainesville Rentals architecture

## Purpose

This site is a private showing tool, not a marketing funnel. Marc finds prospective renters on Zillow and texts them a link to the homepage or a specific property page so they can watch the walkthrough video, browse photos, and read the address and notes.

Renters also use `/repair` to submit maintenance requests. Marc manages listings, media, and repair status at `/admin`.

## Domain and Worker

- Worker name: `gainesville-rentals`
- workers.dev URL: `https://gainesville-rentals.352marc.workers.dev`
- Custom domain: to be added later
- Runtime: Cloudflare Worker (TypeScript)
- Compatibility date: `2026-12-21`

## Bindings

| Binding | Type | Resource |
| --- | --- | --- |
| `DB` | D1 | `gainesville-rentals` (`ee173c29-9a08-4be2-828c-16205ce8c52e`) |
| `MEDIA` | R2 | `gainesville-rentals-media` |

Plain vars in `wrangler.jsonc`:

- `SITE_TITLE`
- `ADMIN_EMAIL`
- `REPAIR_EMAIL`
- `EMAIL_FROM`

## Secrets

Set these with Wrangler. Never commit the values.

- `RESEND_API_KEY`
- `SESSION_SECRET`

```bash
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put SESSION_SECRET
```

Local development uses `.dev.vars` (gitignored). Copy `.dev.vars.example` and fill in real values.

## Data model

D1 tables:

- `properties` — listing metadata, publish flag, sort order, cover/video keys
- `property_photos` — ordered gallery keys
- `magic_links` — hashed one-time admin tokens, 15-minute expiry
- `sessions` — 30-day admin sessions
- `repair_requests` — renter submissions, typed street address and neighborhood, and photo keys

R2 key layout:

- `properties/<slug>/photos/...`
- `properties/<slug>/video.mp4`
- `properties/<slug>/poster...` when a poster is uploaded
- `repairs/<request-id>/<filename>`

Public media is served at `/media/<key>` with prefix checks and HTTP Range support for video scrubbing.

## Auth

`/admin` is passwordless. Only `ADMIN_EMAIL` can receive a magic link. The raw token is never stored; D1 keeps a SHA-256 hash. Successful verification sets an `HttpOnly; SameSite=Lax` signed session cookie (`Secure` on HTTPS).

Mutating routes check `Origin`/`Referer` against the request host.

## Deploy

```bash
npm install
npx wrangler d1 migrations apply gainesville-rentals --remote
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```

Local:

```bash
npx wrangler d1 migrations apply gainesville-rentals --local
npx wrangler dev
```

## Media import

`migrations/0002_seed_properties.sql` seeds the 8 properties. Photos and videos are not in git.

1. Upload files to R2 under the key layout above.
2. Build a JSON manifest of slugs, photo keys, thumbnails, and posters.
3. Generate SQL:

```bash
node scripts/generate-media-seed.mjs path/to/manifest.json > migrations/0003_seed_media.sql
npx wrangler d1 migrations apply gainesville-rentals --remote
```

Wix walkthrough MP4 URLs from the old site require signed tokens and cannot be bulk-downloaded from the saved audit. Upload the original video files through `/admin` or Wrangler.

## Gotchas

- Stillwind has no walkthrough video. The public page must not render a player unless the R2 object exists.
- Video uploads stream `request.body` to R2 so the Worker does not buffer a 100–150 MB file. The host still enforces a request-body limit: 100 MB on workers.dev / Free / Pro, 200 MB on Business. Compress larger tours before upload.
- iPhone `.mov` files are stored at `properties/<slug>/video.mp4` and served as video. Prefer H.264/AAC MP4 for reliable mobile playback.
- Repair photo previews use `blob:` / `data:` URLs; CSP `img-src` allows both.
- Repair form text, including street address and neighborhood, is kept in `sessionStorage` so a mobile camera reload does not wipe the renter's typed fields.
- `/repair` asks for street address and neighborhood as plain text. It does not load the property list.
- Resend's `onboarding@resend.dev` sender can only deliver to the Resend account email until a domain is verified.
- Admin photo/video uploads from the browser send `Origin`, which the Worker requires on POST/PUT.
- D1 foreign keys: delete a property's photo rows before relying on cascade if a migration runner has foreign keys off; the admin delete path removes photos explicitly and then the property.
