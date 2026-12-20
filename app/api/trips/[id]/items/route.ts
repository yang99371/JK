import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: { id: string } };

// 新增单个行程条目：详情页里“添加一项”使用
export async function POST(request: Request, { params }: Params) {
  let supabase, user;
  try {
    const ctx = await getCurrentUser();
    supabase = ctx.supabase;
    user = ctx.user;
  } catch {
    return NextResponse.json({ ok: false, message: '服务未正确配置' }, { status: 500 });
  }
  if (!user) return NextResponse.json({ ok: false, message: '请先登录' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, message: '参数不合法' }, { status: 400 });

  const { data: owned } = await supabase
    .from('trips')
    .select('id')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!owned) return NextResponse.json({ ok: false, message: '行程不存在或无权修改' }, { status: 403 });

  const dayIndex = Number(body.day_index);
  if (!Number.isInteger(dayIndex) || dayIndex < 1) {
    return NextResponse.json({ ok: false, message: '天数不合法' }, { status: 400 });
  }

  const { data: last } = await supabase
    .from('trip_items')
    .select('sort_order')
    .eq('trip_id', params.id)
    .eq('day_index', dayIndex)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const cost = Number(body.cost ?? 0);

  const { data, error } = await supabase
    .from('trip_items')
    .insert({
      trip_id: params.id,
      day_index: dayIndex,
      sort_order: (last?.sort_order ?? -1) + 1,
      time_slot: String(body.time_slot ?? '').slice(0, 20),
      title: String(body.title ?? '新增安排').slice(0, 60),
      location: String(body.location ?? '').slice(0, 80),
      activity: String(body.activity ?? '').slice(0, 300),
      cost: Number.isNaN(cost) || cost < 0 ? 0 : cost,
      tip: String(body.tip ?? '').slice(0, 200),
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ ok: false, message: '添加失败' }, { status: 500 });
  return NextResponse.json({ ok: true, data });
}
