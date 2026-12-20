import Link from 'next/link';
import { notFound } from 'next/navigation';
import TripView from '@/components/TripView';
import { getCurrentUser } from '@/lib/supabase/server';
import type { TripWithItems } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function SharePage({ params }: { params: { id: string } }) {
  const { supabase } = await getCurrentUser();

  // 未登录也能访问：能否查到数据完全由 trips 表的 select 策略（is_public = true）决定
  const { data } = await supabase
    .from('trips')
    .select('*, trip_items(*)')
    .eq('id', params.id)
    .maybeSingle();

  if (!data) notFound();

  const trip = data as TripWithItems;

  return (
    <div className="min-h-screen">
      <header className="no-print border-b border-line bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <span className="text-sm font-medium">AI 旅行计划生成器</span>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-brand">
              我也要生成一份
            </Link>
          </div>
        </div>
      </header>
      <TripView trip={trip} canEdit={false} shareMode />
    </div>
  );
}
