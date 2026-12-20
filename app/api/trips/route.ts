import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  let supabase, user;
  try {
    const ctx = await getCurrentUser();
    supabase = ctx.supabase;
    user = ctx.user;
  } catch {
    return NextResponse.json({ ok: false, message: '服务未正确配置' }, { status: 500 });
  }

  if (!user) {
    return NextResponse.json({ ok: false, message: '请先登录' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('trips')
    .select('id,title,destination,start_date,days,people,budget,tags,summary,is_public,created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, message: '查询失败' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, data });
}
