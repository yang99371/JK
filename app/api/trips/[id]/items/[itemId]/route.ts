import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: { id: string; itemId: string } };

export async function PATCH(request: Request, { params }: Params) {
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

  const patch: Record<string, unknown> = {};
  if (typeof body.time_slot === 'string') patch.time_slot = body.time_slot.slice(0, 20);
  if (typeof body.title === 'string') patch.title = body.title.slice(0, 60);
  if (typeof body.location === 'string') patch.location = body.location.slice(0, 80);
  if (typeof body.activity === 'string') patch.activity = body.activity.slice(0, 300);
  if (typeof body.tip === 'string') patch.tip = body.tip.slice(0, 200);
  if (body.cost !== undefined) {
    const cost = Number(body.cost);
    if (Number.isNaN(cost) || cost < 0) {
      return NextResponse.json({ ok: false, message: '花费必须是不小于 0 的数字' }, { status: 400 });
    }
    patch.cost = cost;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ ok: false, message: '没有需要更新的字段' }, { status: 400 });
  }

  // 先确认条目所属行程确实是当前用户的，再更新，双重保险（RLS 之外的应用层校验）
  const { data: owned } = await supabase
    .from('trips')
    .select('id')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!owned) return NextResponse.json({ ok: false, message: '行程不存在或无权修改' }, { status: 403 });

  const { data, error } = await supabase
    .from('trip_items')
    .update(patch)
    .eq('id', params.itemId)
    .eq('trip_id', params.id)
    .select('*')
    .maybeSingle();

  if (error) return NextResponse.json({ ok: false, message: '更新失败' }, { status: 500 });
  if (!data) return NextResponse.json({ ok: false, message: '条目不存在' }, { status: 404 });

  return NextResponse.json({ ok: true, data });
}

export async function DELETE(_request: Request, { params }: Params) {
  let supabase, user;
  try {
    const ctx = await getCurrentUser();
    supabase = ctx.supabase;
    user = ctx.user;
  } catch {
    return NextResponse.json({ ok: false, message: '服务未正确配置' }, { status: 500 });
  }
  if (!user) return NextResponse.json({ ok: false, message: '请先登录' }, { status: 401 });

  const { data: owned } = await supabase
    .from('trips')
    .select('id')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!owned) return NextResponse.json({ ok: false, message: '行程不存在或无权修改' }, { status: 403 });

  const { error } = await supabase
    .from('trip_items')
    .delete()
    .eq('id', params.itemId)
    .eq('trip_id', params.id);

  if (error) return NextResponse.json({ ok: false, message: '删除失败' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
