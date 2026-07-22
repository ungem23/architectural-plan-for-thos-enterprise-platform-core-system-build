import { createClient } from '@/lib/supabase/server';
import type {
  Event,
  Guest,
  MenuCategory,
  MenuItem,
  OrderStatus,
  OrderWithDetails,
  Venue,
} from '@/lib/database.types';

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key && !url.includes('your-project') && key !== 'your-anon-key');
}

export async function getVenues(): Promise<Venue[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from('venues').select('*').order('name');
  if (error) {
    console.error('getVenues', error.message);
    return [];
  }
  return data ?? [];
}

export async function getEvents(): Promise<(Event & { venues: Pick<Venue, 'name' | 'slug'> | null })[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('events')
    .select('*, venues(name, slug)')
    .order('starts_at', { ascending: false });
  if (error) {
    console.error('getEvents', error.message);
    return [];
  }
  return data ?? [];
}

export async function getGuests(): Promise<(Guest & { events: Pick<Event, 'name' | 'slug'> | null })[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('guests')
    .select('*, events(name, slug)')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    console.error('getGuests', error.message);
    return [];
  }
  return data ?? [];
}

export async function getMenuOverview(): Promise<{
  categories: MenuCategory[];
  items: MenuItem[];
}> {
  if (!isSupabaseConfigured()) return { categories: [], items: [] };
  const supabase = await createClient();
  const [categoriesResult, itemsResult] = await Promise.all([
    supabase.from('menu_categories').select('*').order('sort_order'),
    supabase.from('menu_items').select('*').order('sort_order'),
  ]);
  if (categoriesResult.error) console.error('getMenuOverview categories', categoriesResult.error.message);
  if (itemsResult.error) console.error('getMenuOverview items', itemsResult.error.message);
  return {
    categories: categoriesResult.data ?? [],
    items: itemsResult.data ?? [],
  };
}

export async function getOrdersForKitchen(): Promise<OrderWithDetails[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      guests(full_name, table_label, access_token),
      order_items(*, menu_items(name))
    `,
    )
    .neq('status', 'cancelled')
    .order('created_at', { ascending: true });
  if (error) {
    console.error('getOrdersForKitchen', error.message);
    return [];
  }
  return (data as OrderWithDetails[] | null) ?? [];
}

export async function getAdminOrderSummary(): Promise<{
  total: number;
  pending: number;
  preparing: number;
  ready: number;
}> {
  if (!isSupabaseConfigured()) {
    return { total: 0, pending: 0, preparing: 0, ready: 0 };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from('orders').select('status');
  if (error || !data) {
    if (error) console.error('getAdminOrderSummary', error.message);
    return { total: 0, pending: 0, preparing: 0, ready: 0 };
  }
  const counts = { total: data.length, pending: 0, preparing: 0, ready: 0 };
  for (const row of data) {
    if (row.status === 'pending') counts.pending += 1;
    if (row.status === 'preparing') counts.preparing += 1;
    if (row.status === 'ready') counts.ready += 1;
  }
  return counts;
}

export async function getGuestOrderingContext(token: string): Promise<{
  guest: Guest | null;
  event: Event | null;
  venue: Venue | null;
  categories: MenuCategory[];
  items: MenuItem[];
  orders: OrderWithDetails[];
  error: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return {
      guest: null,
      event: null,
      venue: null,
      categories: [],
      items: [],
      orders: [],
      error: 'Supabase is not configured. Add credentials to .env.local.',
    };
  }

  const supabase = await createClient();
  const { data: guest, error: guestError } = await supabase
    .from('guests')
    .select('*')
    .eq('access_token', token)
    .maybeSingle();

  if (guestError || !guest) {
    return {
      guest: null,
      event: null,
      venue: null,
      categories: [],
      items: [],
      orders: [],
      error: guestError?.message ?? 'Guest link is invalid or expired.',
    };
  }

  const { data: event } = await supabase.from('events').select('*').eq('id', guest.event_id).maybeSingle();
  if (!event) {
    return {
      guest,
      event: null,
      venue: null,
      categories: [],
      items: [],
      orders: [],
      error: 'Event not found for this guest.',
    };
  }

  const { data: venue } = await supabase.from('venues').select('*').eq('id', event.venue_id).maybeSingle();

  const { data: categories } = await supabase
    .from('menu_categories')
    .select('*')
    .eq('venue_id', event.venue_id)
    .order('sort_order');

  const categoryIds = (categories ?? []).map((c) => c.id);
  let items: MenuItem[] = [];
  if (categoryIds.length > 0) {
    const { data: menuItems } = await supabase
      .from('menu_items')
      .select('*')
      .in('category_id', categoryIds)
      .eq('is_available', true)
      .order('sort_order');
    items = menuItems ?? [];
  }

  const { data: orders } = await supabase
    .from('orders')
    .select(
      `
      *,
      guests(full_name, table_label, access_token),
      order_items(*, menu_items(name))
    `,
    )
    .eq('guest_id', guest.id)
    .order('created_at', { ascending: false });

  return {
    guest,
    event,
    venue: venue ?? null,
    categories: categories ?? [],
    items,
    orders: (orders as OrderWithDetails[] | null) ?? [],
    error: null,
  };
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'pending',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
];
