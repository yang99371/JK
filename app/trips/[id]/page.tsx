import { notFound, redirect } from 'next/navigation';
import Nav from '@/components/Nav';
import TripView from '@/components/TripView';
import { getCurrentUser } from '@/lib/supabase/server';
import type { TripWithItems } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function TripDetailPage({ params }: { params: { id: string } }) {
  const { supabase, user } = await getCurrentUser();

  if (!user) {
    redirect(`/login?next=/trips/${params.id}`);
  }

  const { data } = await supabase
    .from('trips')
    .select('*, trip_items(*)')
    .eq('id', params.id)
    .maybeSingle();

  if (!data) notFound();

  const trip = data as TripWithItems;
  if (trip.user_id !== user.id) {
    redirect(`/share/${params.id}`);
  }

  return (
    <div className="min-h-screen">
      <Nav active="trips" />
      <TripView trip={trip} canEdit />
    </div>
  );
}
