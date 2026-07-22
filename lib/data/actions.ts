'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/data/queries';
import type { OrderStatus } from '@/lib/database.types';

export type ActionResult = { ok: true; message: string } | { ok: false; message: string };

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: 'Supabase is not configured.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath('/admin/kitchen');
  revalidatePath('/admin');
  return { ok: true, message: `Order marked ${status}.` };
}

export async function placeGuestOrder(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: 'Supabase is not configured.' };
  }

  const guestId = String(formData.get('guestId') ?? '');
  const eventId = String(formData.get('eventId') ?? '');
  const notes = String(formData.get('notes') ?? '').trim() || null;
  const token = String(formData.get('token') ?? '');
  const rawItems = String(formData.get('items') ?? '[]');

  type CartLine = { menuItemId: string; quantity: number; unitPrice: number };
  let items: CartLine[] = [];
  try {
    items = JSON.parse(rawItems) as CartLine[];
  } catch {
    return { ok: false, message: 'Invalid cart payload.' };
  }

  const cleaned = items.filter((item) => item.quantity > 0);
  if (!guestId || !eventId || cleaned.length === 0) {
    return { ok: false, message: 'Add at least one menu item before placing an order.' };
  }

  const supabase = await createClient();

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      event_id: eventId,
      guest_id: guestId,
      status: 'pending',
      notes,
    })
    .select('id')
    .single();

  if (orderError || !order) {
    return { ok: false, message: orderError?.message ?? 'Could not create order.' };
  }

  const { error: itemsError } = await supabase.from('order_items').insert(
    cleaned.map((item) => ({
      order_id: order.id,
      menu_item_id: item.menuItemId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
    })),
  );

  if (itemsError) {
    await supabase.from('orders').delete().eq('id', order.id);
    return { ok: false, message: itemsError.message };
  }

  revalidatePath(`/order/${token}`);
  revalidatePath('/admin/kitchen');
  revalidatePath('/admin');
  return { ok: true, message: 'Order submitted to the kitchen.' };
}
