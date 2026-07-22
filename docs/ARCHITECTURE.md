# THOS GroupOrder Enterprise MVP — Architecture Plan

## Product

THOS GroupOrder is an enterprise event catering / group-ordering platform. Venues host events; guests place orders against a curated menu; kitchen staff fulfill orders in real time; admins manage venues, events, guests, and menus.

## Stack

| Layer | Choice |
| --- | --- |
| App framework | Next.js App Router (TypeScript) |
| UI | React Server + Client Components, CSS modules |
| Data / Auth | Supabase (PostgreSQL + Auth + Realtime) |
| Security | Postgres Row Level Security (RLS) |

## Surfaces

1. **Landing** (`/`) — brand entry, product overview, navigation into Admin / Kitchen / Guest flows.
2. **Admin Dashboard** (`/admin`) — venues, events, guests, menu categories/items, order overview.
3. **Kitchen Dashboard** (`/admin/kitchen`) — live order queue with status transitions (`pending` → `preparing` → `ready` → `delivered` / `cancelled`).
4. **Guest Ordering** (`/order/[token]`) — tokenized guest menu browsing and order placement (no login).

## Supabase integration

Standard SSR helpers (do not replace):

- `.env.local` — `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `lib/supabase/client.ts` — browser client
- `lib/supabase/server.ts` — server component / route handler client
- `lib/supabase/middleware.ts` + root `middleware.ts` — session refresh

Every page loads data through these clients.

## Domain model

```
venues 1──* events 1──* guests
              │
              ├──* orders *──1 guests
              │       └──* order_items *──1 menu_items
              │
menu_categories 1──* menu_items
       ▲
       └── venue-scoped
```

### Tables

| Table | Purpose |
| --- | --- |
| `venues` | Physical / logical venues |
| `events` | Time-bounded ordering windows under a venue |
| `guests` | Invited diners with opaque `access_token` |
| `orders` | Guest order headers + kitchen status |
| `order_items` | Line items (qty, price snapshot, notes) |
| `menu_categories` | Venue menu sections |
| `menu_items` | Sellable items under a category |

Migrations live in `supabase/migrations/`.

## RLS strategy

- Enable RLS on every domain table.
- **Authenticated staff** (`authenticated` role): full CRUD for operational dashboards.
- **Anonymous guests**:
  - `SELECT` open-event menu (categories/items) and own guest row by `access_token` claim pattern via RPC-safe filters from the app.
  - `INSERT` orders / order_items for their guest.
  - `SELECT` own orders.
- Prefer least privilege; service role is never shipped to the browser.

## Runtime flows

1. Admin creates venue → event → menu → guests (each guest gets `access_token`).
2. Guest opens `/order/{access_token}`, browses menu, submits order.
3. Kitchen dashboard lists open orders (optionally realtime), updates status.
4. Admin monitors fulfillment across events.

## Non-goals (MVP)

- Payments / invoicing
- Multi-tenant org hierarchy beyond venues
- Push notifications / SMS
- Advanced analytics
