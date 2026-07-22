'use client';

import { useMemo, useState, useTransition } from 'react';
import { placeGuestOrder } from '@/lib/data/actions';
import type { Guest, MenuCategory, MenuItem, OrderWithDetails } from '@/lib/database.types';
import styles from './GuestOrderForm.module.css';

type Props = {
  token: string;
  guest: Guest;
  eventId: string;
  orderingOpen: boolean;
  categories: MenuCategory[];
  items: MenuItem[];
  existingOrders: OrderWithDetails[];
};

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

export function GuestOrderForm({
  token,
  guest,
  eventId,
  orderingOpen,
  categories,
  items,
  existingOrders,
}: Props) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const cart = useMemo(() => {
    return items
      .map((item) => ({
        menuItemId: item.id,
        name: item.name,
        unitPrice: Number(item.price),
        quantity: quantities[item.id] ?? 0,
      }))
      .filter((line) => line.quantity > 0);
  }, [items, quantities]);

  const cartTotal = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  function setQty(itemId: string, value: number) {
    setQuantities((prev) => ({ ...prev, [itemId]: Math.max(0, value) }));
  }

  function submit() {
    const formData = new FormData();
    formData.set('guestId', guest.id);
    formData.set('eventId', eventId);
    formData.set('token', token);
    formData.set('notes', notes);
    formData.set(
      'items',
      JSON.stringify(
        cart.map((line) => ({
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
        })),
      ),
    );

    startTransition(async () => {
      const result = await placeGuestOrder(formData);
      setMessage(result.message);
      if (result.ok) {
        setQuantities({});
        setNotes('');
      }
    });
  }

  return (
    <div className={styles.layout}>
      <section className={styles.menu}>
        {categories.length === 0 ? (
          <p className={styles.empty}>No menu is published for this venue yet.</p>
        ) : (
          categories.map((category) => {
            const categoryItems = items.filter((item) => item.category_id === category.id);
            if (categoryItems.length === 0) return null;
            return (
              <div key={category.id} className={styles.category}>
                <h2>{category.name}</h2>
                <ul>
                  {categoryItems.map((item) => (
                    <li key={item.id}>
                      <div>
                        <p className={styles.itemName}>{item.name}</p>
                        {item.description ? <p className={styles.itemDesc}>{item.description}</p> : null}
                        <p className={styles.price}>{formatMoney(Number(item.price))}</p>
                      </div>
                      <div className={styles.qty}>
                        <button
                          type="button"
                          aria-label={`Decrease ${item.name}`}
                          onClick={() => setQty(item.id, (quantities[item.id] ?? 0) - 1)}
                          disabled={!orderingOpen}
                        >
                          −
                        </button>
                        <span>{quantities[item.id] ?? 0}</span>
                        <button
                          type="button"
                          aria-label={`Increase ${item.name}`}
                          onClick={() => setQty(item.id, (quantities[item.id] ?? 0) + 1)}
                          disabled={!orderingOpen}
                        >
                          +
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </section>

      <aside className={styles.cart}>
        <h2>Your order</h2>
        {!orderingOpen ? (
          <p className={styles.empty}>Ordering is closed for this event.</p>
        ) : cart.length === 0 ? (
          <p className={styles.empty}>Select items from the menu.</p>
        ) : (
          <ul className={styles.cartList}>
            {cart.map((line) => (
              <li key={line.menuItemId}>
                <span>
                  {line.quantity}× {line.name}
                </span>
                <span>{formatMoney(line.unitPrice * line.quantity)}</span>
              </li>
            ))}
          </ul>
        )}

        <label className={styles.notes}>
          Notes for the kitchen
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            disabled={!orderingOpen}
            placeholder="Allergies, timing, or special requests"
          />
        </label>

        <div className={styles.cartFooter}>
          <strong>{formatMoney(cartTotal)}</strong>
          <button type="button" disabled={!orderingOpen || pending || cart.length === 0} onClick={submit}>
            {pending ? 'Sending…' : 'Place order'}
          </button>
        </div>

        {message ? <p className={styles.message}>{message}</p> : null}

        {existingOrders.length > 0 ? (
          <div className={styles.history}>
            <h3>Previous orders</h3>
            <ul>
              {existingOrders.map((order) => (
                <li key={order.id}>
                  <span>{new Date(order.created_at).toLocaleString()}</span>
                  <span className={styles.historyStatus}>{order.status}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
