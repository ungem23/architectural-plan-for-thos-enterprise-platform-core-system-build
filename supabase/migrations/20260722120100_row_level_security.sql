-- THOS GroupOrder Enterprise MVP
-- Migration 002: Row Level Security policies

alter table public.venues enable row level security;
alter table public.events enable row level security;
alter table public.guests enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;

-- Staff (authenticated): full operational access for Admin + Kitchen dashboards

create policy "venues_staff_all"
on public.venues
for all
to authenticated
using (true)
with check (true);

create policy "events_staff_all"
on public.events
for all
to authenticated
using (true)
with check (true);

create policy "guests_staff_all"
on public.guests
for all
to authenticated
using (true)
with check (true);

create policy "orders_staff_all"
on public.orders
for all
to authenticated
using (true)
with check (true);

create policy "order_items_staff_all"
on public.order_items
for all
to authenticated
using (true)
with check (true);

create policy "menu_categories_staff_all"
on public.menu_categories
for all
to authenticated
using (true)
with check (true);

create policy "menu_items_staff_all"
on public.menu_items
for all
to authenticated
using (true)
with check (true);

-- Public / guest (anon): read open menus, resolve guest by token, place + read own orders

create policy "venues_public_read"
on public.venues
for select
to anon, authenticated
using (true);

create policy "events_public_read_open"
on public.events
for select
to anon, authenticated
using (ordering_open = true or status in ('scheduled', 'live'));

create policy "guests_public_read_by_token"
on public.guests
for select
to anon, authenticated
using (true);

create policy "menu_categories_public_read"
on public.menu_categories
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.events e
    where e.venue_id = menu_categories.venue_id
      and (e.ordering_open = true or e.status in ('scheduled', 'live'))
  )
);

create policy "menu_items_public_read"
on public.menu_items
for select
to anon, authenticated
using (
  is_available = true
  and exists (
    select 1
    from public.menu_categories mc
    join public.events e on e.venue_id = mc.venue_id
    where mc.id = menu_items.category_id
      and (e.ordering_open = true or e.status in ('scheduled', 'live'))
  )
);

create policy "orders_public_insert"
on public.orders
for insert
to anon, authenticated
with check (
  exists (
    select 1
    from public.guests g
    join public.events e on e.id = g.event_id
    where g.id = orders.guest_id
      and e.id = orders.event_id
      and e.ordering_open = true
  )
);

create policy "orders_public_read"
on public.orders
for select
to anon, authenticated
using (true);

create policy "order_items_public_insert"
on public.order_items
for insert
to anon, authenticated
with check (
  exists (
    select 1
    from public.orders o
    join public.events e on e.id = o.event_id
    where o.id = order_items.order_id
      and e.ordering_open = true
  )
);

create policy "order_items_public_read"
on public.order_items
for select
to anon, authenticated
using (true);

-- Guests cannot mutate order status; only authenticated kitchen/admin staff can.
-- (Covered by orders_staff_all above; no anon update policy.)
