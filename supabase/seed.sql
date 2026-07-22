-- Optional seed data for local demos (run after migrations)

insert into public.venues (name, slug, address, timezone)
values ('THOS Pavilion', 'thos-pavilion', '100 Harbor Way', 'America/New_York')
on conflict (slug) do nothing;

with v as (
  select id from public.venues where slug = 'thos-pavilion'
)
insert into public.events (venue_id, name, slug, starts_at, ends_at, status, ordering_open)
select v.id, 'Summer Board Dinner', 'summer-board-dinner', now() + interval '1 hour', now() + interval '5 hours', 'live', true
from v
on conflict (venue_id, slug) do nothing;

with v as (
  select id from public.venues where slug = 'thos-pavilion'
)
insert into public.menu_categories (venue_id, name, sort_order)
select v.id, 'Starters', 1 from v
union all
select v.id, 'Mains', 2 from v;

insert into public.menu_items (category_id, name, description, price, sort_order)
select c.id, 'Citrus oysters', 'Half dozen, mignonette', 24.00, 1
from public.menu_categories c
join public.venues v on v.id = c.venue_id
where v.slug = 'thos-pavilion' and c.name = 'Starters';

insert into public.menu_items (category_id, name, description, price, sort_order)
select c.id, 'Herb roasted chicken', 'Charred lemon, pan jus', 32.00, 1
from public.menu_categories c
join public.venues v on v.id = c.venue_id
where v.slug = 'thos-pavilion' and c.name = 'Mains';

insert into public.guests (event_id, full_name, email, table_label)
select e.id, 'Alex Guest', 'alex@example.com', 'A1'
from public.events e
join public.venues v on v.id = e.venue_id
where v.slug = 'thos-pavilion' and e.slug = 'summer-board-dinner';
