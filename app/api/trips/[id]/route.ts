import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  let supabase, user;
  try {
    const ctx = await getCurrentUser();
    supabase = ctx.supabase;
    user = ctx.user;
  } catch {
    return NextResponse.json({ ok: false, message: '服务未正确配置' }, { status: 500 });
  }

  // 公开行程允许未登录访问，是否可见由 RLS 的 select 策略决定
  const { data, error } = await supabase
    .from('trips')
    .select('*, trip_items(*)')
    .eq('id', params.id)
    .order('sort_order', { referencedTable: 'trip_items', ascending: true })
    .maybeSingle();

  if (error) {
    return NextResponse.json({ ok: false, message: '查询失败' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ ok: false, message: '行程不存在或无权访问' }, { status: 404 });
  }
  if (!user && !data.is_public) {
    return NextResponse.json({ ok: false, message: '行程不存在或无权访问' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, data });
}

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

  const body = (await request.json().catch(() => null)) as
    | { title?: string; is_public?: boolean; summary?: string }
    | null;
  if (!body) return NextResponse.json({ ok: false, message: '参数不合法' }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof body.title === 'string') {
    if (!body.title.trim() || body.title.length > 60) {
      return NextResponse.json({ ok: false, message: '标题不能为空且不超过 60 字' }, { status: 400 });
    }
    patch.title = body.title.trim();
  }
  if (typeof body.is_public === 'boolean') patch.is_public = body.is_public;
  if (typeof body.summary === 'string') patch.summary = body.summary.slice(0, 300);

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ ok: false, message: '没有需要更新的字段' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('trips')
    .update(patch)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select('id,title,is_public,summary')
    .maybeSingle();

  if (error) return NextResponse.json({ ok: false, message: '更新失败' }, { status: 500 });
  if (!data) return NextResponse.json({ ok: false, message: '行程不存在或无权修改' }, { status: 403 });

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

  const { error } = await supabase.from('trips').delete().eq('id', params.id).eq('user_id', user.id);
  if (error) return NextResponse.json({ ok: false, message: '删除失败' }, { status: 500 });

  return NextResponse.json({ ok: true });
}
