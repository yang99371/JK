import Link from 'next/link';
import { redirect } from 'next/navigation';
import Nav from '@/components/Nav';
import DeleteTripButton from '@/components/DeleteTripButton';
import { getCurrentUser } from '@/lib/supabase/server';
import type { Trip } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function TripsPage() {
  const { supabase, user } = await getCurrentUser();

  if (!user) {
    redirect('/login?next=/trips');
  }

  const { data } = await supabase
    .from('trips')
    .select('id,title,destination,start_date,days,people,budget,summary,is_public,created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const trips = (data ?? []) as Pick<
    Trip,
    'id' | 'title' | 'destination' | 'start_date' | 'days' | 'people' | 'budget' | 'summary' | 'is_public' | 'created_at'
  >[];

  return (
    <div className="min-h-screen">
      <Nav active="trips" />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">我的行程</h1>
            <p className="mt-1 text-sm text-muted">共 {trips.length} 份，点击卡片查看或修改</p>
          </div>
          <Link
            href="/"
            className="rounded-lg bg-brand px-4 py-2 text-sm text-white transition hover:opacity-90"
          >
            新建行程
          </Link>
        </div>

        {trips.length === 0 ? (
          <div className="mt-16 rounded-card border border-dashed border-line bg-white py-16 text-center">
            <p className="text-sm text-muted">还没有行程，先去生成一份试试</p>
            <Link href="/" className="mt-4 inline-block text-sm font-medium text-brand">
              去生成 →
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {trips.map((trip) => (
              <div
                key={trip.id}
                className="group rounded-card border border-line bg-white p-5 transition hover:border-ink/20 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/trips/${trip.id}`} className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold group-hover:text-brand">
                      {trip.title}
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      {trip.destination} · {trip.start_date ?? '日期待定'} · {trip.days} 天 ·{' '}
                      {trip.people} 人
                    </p>
                  </Link>
                  <div className="flex shrink-0 items-center gap-2">
                    {trip.is_public && (
                      <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] text-green-700">
                        已分享
                      </span>
                    )}
                    <DeleteTripButton id={trip.id} />
                  </div>
                </div>
                <Link href={`/trips/${trip.id}`}>
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">
                    {trip.summary || '暂无概述'}
                  </p>
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
