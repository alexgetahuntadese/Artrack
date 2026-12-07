# TizitaCraft

TizitaCraft is a mobile-first prototype for ETTE's 12-week artisan provenance pilot. It includes public item stories, QR hangtags, a local-first tag studio, mock tips, and a pilot sales and payout dashboard.

## Run locally

Requires Node.js 22.5 or later (the local SQLite adapter uses the built-in `node:sqlite` module).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Production commands are `npm run typecheck`, `npm run build`, and `npm start`.

## Pages

- `/` — overview and seeded product stories.
- `/story/TZT-0001` — public provenance page. Unknown tags show a friendly recovery page.
- `/studio` — register individual artisan and item drafts, add an optional YouTube story link, and print QR hangtags.
- `/catalog` — import up to 100 catalog products from CSV, validate and serialize each item, queue offline, sync and print QR labels in a batch. Supported YouTube watch, short, and live links embed on registered item stories.
- `/pilot` — filter the 12-week seeded shop and SKU data and export the current view to CSV.

## Pilot data and offline behavior

The five artisan profiles, six Ethiopian craft products, and test/comparison sales in `lib/data.ts` are deterministic demo data, so every route has content on first run without accounts or paid services. Studio drafts are saved in browser `localStorage` while offline and posted to the local SQLite registry (`data/tizita.sqlite`) when synced. Tip events are saved locally for offline resilience and posted to SQLite when online. The database schema is initialized automatically on first API write. The QR sheet and story page generate codes with the `qrcode` package. Payments are simulated only; the audio control is a placeholder and the transcript is available as text. The YouTube field links an already-uploaded Public or Unlisted video. Automated publishing requires a channel-owner OAuth setup and the source video file; the demo never uploads or publishes content on its own.

The local SQLite API is intended for a single-instance pilot deployment. On Vercel, the database uses `/tmp` so API writes work, but that filesystem is ephemeral and can be cleared between invocations; add a durable managed SQLite/Postgres service before relying on deployed sync or tips. Before production rollout, add authentication/authorization, formal migrations, audit records, conflict handling, and backups; idempotent draft IDs are enforced, but tip submissions need client-generated idempotency keys. Reconcile real POS and payout records. The seeded sales data and indicative 40% artisan allocation must be replaced with ETTE-approved pilot figures. Don't use the demo as a payment processor or as a source of financial records.

## Tag IDs

Seeded tags are `TZT-0001` through `TZT-0006`. Drafts receive sequential IDs after the seed set within the current browser queue. Printed QR codes use the current app origin, so tags generated on localhost need to be regenerated with the deployed origin before physical printing.

