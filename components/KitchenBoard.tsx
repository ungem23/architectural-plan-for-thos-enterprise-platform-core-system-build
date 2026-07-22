'use client';

import { useTransition } from 'react';
import { updateOrderStatus } from '@/lib/data/actions';
import type { OrderStatus, OrderWithDetails } from '@/lib/database.types';
import styles from './KitchenBoard.module.css';

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'preparing',
  preparing: 'ready',
  ready: 'delivered',
};

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

export function KitchenBoard({ orders }: { orders: OrderWithDetails[] }) {
  const [pending, startTransition] = useTransition();

  function advance(orderId: string, status: OrderStatus) {
    const next = NEXT_STATUS[status];
    if (!next) return;
    startTransition(async () => {
      await updateOrderStatus(orderId, next);
    });
  }

  function cancel(orderId: string) {
    startTransition(async () => {
      await updateOrderStatus(orderId, 'cancelled');
    });
  }

  if (orders.length === 0) {
    return (
      <p className={styles.empty}>
        No active kitchen tickets. New guest orders will appear here once Supabase is connected and
        events are live.
      </p>
    );
  }

  return (
    <div className={styles.board}>
      {orders.map((order) => {
        const total = order.order_items.reduce(
          (sum, item) => sum + Number(item.unit_price) * item.quantity,
          0,
        );
        const next = NEXT_STATUS[order.status];

        return (
          <article key={order.id} className={styles.ticket} data-status={order.status}>
            <header className={styles.ticketHeader}>
              <div>
                <p className={styles.guest}>{order.guests?.full_name ?? 'Guest'}</p>
                <p className={styles.meta}>
                  {order.guests?.table_label ? `Table ${order.guests.table_label}` : 'No table'} ·{' '}
                  {new Date(order.created_at).toLocaleTimeString()}
                </p>
              </div>
              <span className={styles.status}>{order.status}</span>
            </header>

            <ul className={styles.items}>
              {order.order_items.map((item) => (
                <li key={item.id}>
                  <strong>{item.quantity}×</strong> {item.menu_items?.name ?? 'Item'}
                  <span>{formatMoney(Number(item.unit_price) * item.quantity)}</span>
                </li>
              ))}
            </ul>

            {order.notes ? <p className={styles.notes}>{order.notes}</p> : null}

            <footer className={styles.footer}>
              <span className={styles.total}>{formatMoney(total)}</span>
              <div className={styles.actions}>
                {order.status !== 'delivered' && order.status !== 'cancelled' ? (
                  <button
                    type="button"
                    className={styles.secondary}
                    disabled={pending}
                    onClick={() => cancel(order.id)}
                  >
                    Cancel
                  </button>
                ) : null}
                {next ? (
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={pending}
                    onClick={() => advance(order.id, order.status)}
                  >
                    Mark {next}
                  </button>
                ) : null}
              </div>
            </footer>
          </article>
        );
      })}
    </div>
  );
}
