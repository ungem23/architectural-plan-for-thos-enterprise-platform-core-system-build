# THOS GroupOrder Enterprise MVP

Event group-ordering for venues: Admin, Kitchen, and tokenized Guest flows on Next.js + Supabase.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the system plan.

## Setup

1. Copy `.env.example` → `.env.local` and set Supabase URL + anon key.
2. Apply migrations in `supabase/migrations/` (SQL editor or Supabase CLI).
3. `npm install && npm run dev`

## Scripts

- `npm run dev` — local development
- `npm run lint` — ESLint
- `npm run build` — production build

## Routes

| Path | Surface |
| --- | --- |
| `/` | Landing |
| `/admin` | Admin Dashboard |
| `/admin/kitchen` | Kitchen Dashboard |
| `/order/[token]` | Guest Ordering |
