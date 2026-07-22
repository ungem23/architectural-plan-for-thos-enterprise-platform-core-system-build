import type { Metadata } from 'next';
import {
  getAdminOrderSummary,
  getEvents,
  getGuests,
  getMenuOverview,
  getVenues,
  isSupabaseConfigured,
} from '@/lib/data/queries';

export const metadata: Metadata = {
  title: 'Admin',
};

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const configured = isSupabaseConfigured();
  const [venues, events, guests, menu, orderSummary] = await Promise.all([
    getVenues(),
    getEvents(),
    getGuests(),
    getMenuOverview(),
    getAdminOrderSummary(),
  ]);

  return (
    <>
      <div className="pageIntro">
        <h1>Admin Dashboard</h1>
        <p>Manage venues, events, guests, menus, and live order volume across THOS GroupOrder.</p>
      </div>

      {!configured ? (
        <p className="banner" role="status">
          Supabase credentials are placeholders. Update <code>.env.local</code> and apply SQL
          migrations under <code>supabase/migrations</code> to load live data.
        </p>
      ) : null}

      <div className="gridStats">
        <div className="stat">
          <span>Venues</span>
          <strong>{venues.length}</strong>
        </div>
        <div className="stat">
          <span>Events</span>
          <strong>{events.length}</strong>
        </div>
        <div className="stat">
          <span>Guests</span>
          <strong>{guests.length}</strong>
        </div>
        <div className="stat">
          <span>Open tickets</span>
          <strong>{orderSummary.pending + orderSummary.preparing + orderSummary.ready}</strong>
        </div>
      </div>

      <section className="panel">
        <h2>Venues</h2>
        {venues.length === 0 ? (
          <p className="muted">No venues yet.</p>
        ) : (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Timezone</th>
                  <th>Address</th>
                </tr>
              </thead>
              <tbody>
                {venues.map((venue) => (
                  <tr key={venue.id}>
                    <td>{venue.name}</td>
                    <td>{venue.slug}</td>
                    <td>{venue.timezone}</td>
                    <td>{venue.address ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Events</h2>
        {events.length === 0 ? (
          <p className="muted">No events yet.</p>
        ) : (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Venue</th>
                  <th>Status</th>
                  <th>Ordering</th>
                  <th>Starts</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td>{event.name}</td>
                    <td>{event.venues?.name ?? '—'}</td>
                    <td>{event.status}</td>
                    <td>{event.ordering_open ? 'Open' : 'Closed'}</td>
                    <td>{new Date(event.starts_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Guests</h2>
        {guests.length === 0 ? (
          <p className="muted">No guests invited yet.</p>
        ) : (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Event</th>
                  <th>Table</th>
                  <th>Order link token</th>
                </tr>
              </thead>
              <tbody>
                {guests.map((guest) => (
                  <tr key={guest.id}>
                    <td>{guest.full_name}</td>
                    <td>{guest.events?.name ?? '—'}</td>
                    <td>{guest.table_label ?? '—'}</td>
                    <td>
                      <code>/order/{guest.access_token}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Menu</h2>
        {menu.categories.length === 0 ? (
          <p className="muted">No menu categories published.</p>
        ) : (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Item</th>
                  <th>Price</th>
                  <th>Available</th>
                </tr>
              </thead>
              <tbody>
                {menu.categories.flatMap((category) => {
                  const items = menu.items.filter((item) => item.category_id === category.id);
                  if (items.length === 0) {
                    return [
                      <tr key={category.id}>
                        <td>{category.name}</td>
                        <td colSpan={3} className="muted">
                          No items
                        </td>
                      </tr>,
                    ];
                  }
                  return items.map((item) => (
                    <tr key={item.id}>
                      <td>{category.name}</td>
                      <td>
                        <strong>{item.name}</strong>
                        {item.description ? <div className="muted">{item.description}</div> : null}
                      </td>
                      <td>${Number(item.price).toFixed(2)}</td>
                      <td>{item.is_available ? 'Yes' : 'No'}</td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Order volume</h2>
        <p className="muted" style={{ margin: 0 }}>
          Total {orderSummary.total} · Pending {orderSummary.pending} · Preparing{' '}
          {orderSummary.preparing} · Ready {orderSummary.ready}
        </p>
      </section>
    </>
  );
}
