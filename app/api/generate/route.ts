import { NextResponse } from 'next/server';
import { generateTrip } from '@/lib/ark';
import { buildFallbackTrip } from '@/lib/fallback';
import { generateInputSchema } from '@/lib/schema';
import { getCurrentUser } from '@/lib/supabase/server';
import type { AiTripPayload } from '@/lib/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: Request) {
  let supabase;
  let user;
  try {
    const ctx = await getCurrentUser();
    supabase = ctx.supabase;
    user = ctx.user;
  } catch {
    return NextResponse.json({ ok: false, message: '服务未正确配置，请检查环境变量' }, { status: 500 });
  }

  if (!user) {
    return NextResponse.json({ ok: false, message: '请先登录' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = generateInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? '参数不合法' },
      { status: 400 }
    );
  }
  const input = parsed.data;

  let trip: AiTripPayload;
  let degraded = false;
  let notice = '';

  try {
    trip = await generateTrip(input);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    degraded = true;
    if (message === 'ARK_NOT_CONFIGURED') {
      notice = 'AI 服务未配置，已生成可编辑的示例行程';
    } else if (message === 'ARK_UNAUTHORIZED') {
      notice = 'AI 密钥无效或余额不足，已生成可编辑的示例行程';
    } else {
      notice = 'AI 生成超时或格式异常，已生成可编辑的示例行程';
    }
    trip = buildFallbackTrip(input);
  }

  const { data: created, error: tripError } = await supabase
    .from('trips')
    .insert({
      user_id: user.id,
      title: trip.title,
      destination: input.destination,
      start_date: input.startDate,
      days: input.days,
      people: input.people,
      budget: input.budget,
      tags: input.tags,
      preferences: input.preferences ?? '',
      summary: trip.summary,
      budget_json: trip.budget,
    })
    .select('id')
    .single();

  if (tripError || !created) {
    return NextResponse.json({ ok: false, message: '行程保存失败，请稍后重试' }, { status: 500 });
  }

  const rows = trip.days.flatMap((d) =>
    d.items.map((item, index) => ({
      trip_id: created.id,
      day_index: d.day,
      sort_order: index,
      time_slot: item.time,
      title: item.title,
      location: item.location,
      activity: item.activity,
      cost: item.cost,
      tip: item.tip,
    }))
  );

  const { error: itemsError } = await supabase.from('trip_items').insert(rows);
  if (itemsError) {
    return NextResponse.json({ ok: false, message: '行程条目保存失败，请稍后重试' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    data: { id: created.id, degraded, notice, tips: trip.tips },
  });
}
