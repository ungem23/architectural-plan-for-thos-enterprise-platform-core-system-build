import type { Metadata } from 'next';
import { GuestOrderForm } from '@/components/GuestOrderForm';
import { getGuestOrderingContext } from '@/lib/data/queries';

type Props = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const context = await getGuestOrderingContext(token);
  if (!context.guest) {
    return { title: 'Guest ordering' };
  }
  return { title: `${context.guest.full_name} · Order` };
}

export const dynamic = 'force-dynamic';

export default async function GuestOrderPage({ params }: Props) {
  const { token } = await params;
  const context = await getGuestOrderingContext(token);

  if (context.error || !context.guest || !context.event) {
    return (
      <>
        <div className="pageIntro">
          <h1>Guest ordering</h1>
          <p>We could not open this ordering link.</p>
        </div>
        <p className="banner" role="alert">
          {context.error ?? 'Unknown error'}
        </p>
      </>
    );
  }

  return (
    <>
      <div className="pageIntro">
        <h1>{context.venue?.name ?? 'THOS GroupOrder'}</h1>
        <p>
          Welcome, <strong>{context.guest.full_name}</strong>
          {context.guest.table_label ? ` · Table ${context.guest.table_label}` : ''}. Ordering for{' '}
          <strong>{context.event.name}</strong>
          {context.event.ordering_open ? '.' : ' (ordering currently closed).'}
        </p>
      </div>

      <GuestOrderForm
        token={token}
        guest={context.guest}
        eventId={context.event.id}
        orderingOpen={context.event.ordering_open}
        categories={context.categories}
        items={context.items}
        existingOrders={context.orders}
      />
    </>
  );
}
