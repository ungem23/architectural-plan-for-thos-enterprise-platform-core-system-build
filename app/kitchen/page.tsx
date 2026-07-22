import type { Metadata } from 'next';
import { KitchenBoard } from '@/components/KitchenBoard';
import { getOrdersForKitchen, isSupabaseConfigured } from '@/lib/data/queries';

export const metadata: Metadata = {
  title: 'Kitchen',
};

export const dynamic = 'force-dynamic';

export default async function KitchenPage() {
  const configured = isSupabaseConfigured();
  const orders = await getOrdersForKitchen();

  return (
    <>
      <div className="pageIntro">
        <h1>Kitchen Dashboard</h1>
        <p>Live tickets for prep. Advance status as each plate moves through the line.</p>
      </div>

      {!configured ? (
        <p className="banner" role="status">
          Connect Supabase via <code>.env.local</code> to stream live orders into this board.
        </p>
      ) : null}

      <KitchenBoard orders={orders} />
    </>
  );
}
