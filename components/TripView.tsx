'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { TripItem, TripWithItems } from '@/lib/types';

type Props = {
  trip: TripWithItems;
  canEdit: boolean;
  shareMode?: boolean;
};

type EditState = {
  item: TripItem | null;
  dayIndex: number;
  isNew: boolean;
};

const EMPTY = {
  time_slot: '09:00',
  title: '',
  location: '',
  activity: '',
  cost: 0,
  tip: '',
};

export default function TripView({ trip, canEdit, shareMode = false }: Props) {
  const [items, setItems] = useState<TripItem[]>(trip.trip_items ?? []);
  const [title, setTitle] = useState(trip.title);
  const [isPublic, setIsPublic] = useState(trip.is_public);
  const [editing, setEditing] = useState<EditState | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  const grouped = useMemo(() => {
    const map = new Map<number, TripItem[]>();
    [...items]
      .sort((a, b) => a.day_index - b.day_index || a.sort_order - b.sort_order)
      .forEach((item) => {
        const list = map.get(item.day_index) ?? [];
        list.push(item);
        map.set(item.day_index, list);
      });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [items]);

  const totalCost = useMemo(
    () => items.reduce((sum, i) => sum + Number(i.cost ?? 0), 0),
    [items]
  );

  function flash(text: string) {
    setToast(text);
    setTimeout(() => setToast(''), 2200);
  }

  async function saveTitle() {
    const next = window.prompt('修改行程标题', title);
    if (!next || !next.trim() || next === title) return;
    const res = await fetch(`/api/trips/${trip.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: next.trim() }),
    });
    const json = await res.json();
    if (!json.ok) {
      flash(json.message || '修改失败');
      return;
    }
    setTitle(next.trim());
    flash('标题已更新');
  }

  async function toggleShare() {
    const next = !isPublic;
    const res = await fetch(`/api/trips/${trip.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: next }),
    });
    const json = await res.json();
    if (!json.ok) {
      flash(json.message || '操作失败');
      return;
    }
    setIsPublic(next);
    if (next) {
      const url = `${window.location.origin}/share/${trip.id}`;
      try {
        await navigator.clipboard.writeText(url);
        flash('已开启分享，链接已复制');
      } catch {
        flash('已开启分享');
      }
    } else {
      flash('已关闭分享');
    }
  }

  async function submitEdit(payload: Partial<TripItem>, isNew: boolean, dayIndex: number) {
    setBusy(true);
    try {
      if (isNew) {
        const res = await fetch(`/api/trips/${trip.id}/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, day_index: dayIndex }),
        });
        const json = await res.json();
        if (!json.ok) {
          flash(json.message || '添加失败');
          return false;
        }
        setItems((prev) => [...prev, json.data as TripItem]);
        flash('已添加');
        return true;
      }

      const current = editing?.item;
      if (!current) return false;
      const res = await fetch(`/api/trips/${trip.id}/items/${current.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.ok) {
        flash(json.message || '保存失败');
        return false;
      }
      setItems((prev) => prev.map((i) => (i.id === current.id ? (json.data as TripItem) : i)));
      flash('已保存');
      return true;
    } catch {
      flash('网络异常，请重试');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(id: string) {
    if (!window.confirm('确定删除这项安排吗？')) return;
    const res = await fetch(`/api/trips/${trip.id}/items/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.ok) {
      flash(json.message || '删除失败');
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
    flash('已删除');
  }

  return (
    <div className="min-h-screen">
      {toast && (
        <div className="no-print fixed left-1/2 top-5 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-sm text-white shadow">
          {toast}
        </div>
      )}

      <div className="mx-auto max-w-3xl px-6 py-8">
        {shareMode && (
          <p className="no-print mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            内容由 AI 生成，仅供参考。行程中的时间、价格与开放情况请出行前自行确认。
          </p>
        )}

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="print-title text-2xl font-semibold leading-snug tracking-tight">
              {title}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {trip.destination} · {trip.start_date ?? '日期待定'} · {trip.days} 天 · {trip.people} 人
              {trip.budget ? ` · 预算 ${trip.budget} 元` : ''}
            </p>
            {trip.summary && (
              <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm leading-6 text-muted print:bg-white print:px-0">
                {trip.summary}
              </p>
            )}
          </div>

          {canEdit && (
            <div className="no-print flex shrink-0 flex-col items-end gap-2">
              <div className="flex gap-2">
                <button
                  onClick={saveTitle}
                  className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted hover:border-ink hover:text-ink"
                >
                  改标题
                </button>
                <button
                  onClick={toggleShare}
                  className={`rounded-lg border px-3 py-1.5 text-xs ${
                    isPublic
                      ? 'border-green-200 bg-green-50 text-green-700'
                      : 'border-line text-muted hover:border-ink hover:text-ink'
                  }`}
                >
                  {isPublic ? '已分享' : '开启分享'}
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted hover:border-ink hover:text-ink"
                >
                  打印
                </button>
                <Link
                  href="/trips"
                  className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted hover:border-ink hover:text-ink"
                >
                  返回列表
                </Link>
              </div>
            </div>
          )}
        </div>

        {isPublic && shareMode && (
          <p className="no-print mt-4 text-xs text-muted">
            分享链接：/share/{trip.id}
          </p>
        )}

        <div className="mt-8 space-y-8">
          {grouped.map(([day, list], dayIdx) => (
            <section key={day} className={dayIdx > 0 ? 'print-day' : ''}>
              <div className="flex items-center justify-between border-b border-line pb-2">
                <h2 className="text-base font-semibold">
                  第 {day} 天
                  <span className="ml-2 text-xs font-normal text-muted">
                    小计 {list.reduce((s, i) => s + Number(i.cost ?? 0), 0)} 元
                  </span>
                </h2>
                {canEdit && (
                  <button
                    onClick={() =>
                      setEditing({
                        item: null,
                        dayIndex: day,
                        isNew: true,
                      })
                    }
                    className="no-print text-xs text-brand hover:underline"
                  >
                    + 添加一项
                  </button>
                )}
              </div>

              <ol className="mt-3 space-y-3">
                {list.map((item) => (
                  <li
                    key={item.id}
                    className="print-block rounded-card border border-line bg-white p-4 print:border-0 print:border-b print:rounded-none print:p-2"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 w-12 shrink-0 text-sm font-medium text-brand">
                        {item.time_slot || '--:--'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{item.title || '未命名安排'}</p>
                        {item.location && (
                          <p className="mt-0.5 text-xs text-muted">地点：{item.location}</p>
                        )}
                        {item.activity && (
                          <p className="mt-1 text-sm leading-6 text-muted">{item.activity}</p>
                        )}
                        {item.tip && (
                          <p className="mt-1 text-xs text-amber-700">提示：{item.tip}</p>
                        )}
                        {Number(item.cost ?? 0) > 0 && (
                          <p className="mt-1 text-xs text-muted">预估花费 {Number(item.cost)} 元</p>
                        )}
                      </div>
                      {canEdit && (
                        <div className="no-print flex shrink-0 gap-2">
                          <button
                            onClick={() =>
                              setEditing({ item, dayIndex: day, isNew: false })
                            }
                            className="text-xs text-muted hover:text-brand"
                          >
                            编辑
                          </button>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-xs text-muted hover:text-red-600"
                          >
                            删除
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <div className="print-block mt-10 rounded-card border border-line bg-white p-5 print:border-0 print:p-0">
          <h2 className="text-sm font-semibold">预算估算</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div className="flex justify-between border-b border-line pb-1">
              <span className="text-muted">交通</span>
              <span>{trip.budget_json?.transport ?? '—'} 元</span>
            </div>
            <div className="flex justify-between border-b border-line pb-1">
              <span className="text-muted">住宿</span>
              <span>{trip.budget_json?.hotel ?? '—'} 元</span>
            </div>
            <div className="flex justify-between border-b border-line pb-1">
              <span className="text-muted">餐饮</span>
              <span>{trip.budget_json?.food ?? '—'} 元</span>
            </div>
            <div className="flex justify-between border-b border-line pb-1">
              <span className="text-muted">门票</span>
              <span>{trip.budget_json?.ticket ?? '—'} 元</span>
            </div>
            <div className="flex justify-between border-b border-line pb-1">
              <span className="text-muted">其他</span>
              <span>{trip.budget_json?.other ?? '—'} 元</span>
            </div>
            <div className="flex justify-between border-b border-line pb-1 font-medium">
              <span>合计</span>
              <span>{trip.budget_json?.total ?? totalCost} 元</span>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">
            当前行程条目累计 {totalCost} 元（人均 {Math.round(totalCost / Math.max(1, trip.people))} 元）
          </p>
        </div>

        <p className="mt-8 text-xs text-muted print:mt-4">
          内容由 AI 生成，仅供参考；出行前请核对景点开放时间、门票预约与交通班次。
        </p>
      </div>

      {editing && (
        <EditDialog
          key={editing.item?.id ?? `new-${editing.dayIndex}`}
          initial={
            editing.item
              ? {
                  time_slot: editing.item.time_slot ?? '',
                  title: editing.item.title ?? '',
                  location: editing.item.location ?? '',
                  activity: editing.item.activity ?? '',
                  cost: Number(editing.item.cost ?? 0),
                  tip: editing.item.tip ?? '',
                }
              : { ...EMPTY }
          }
          isNew={editing.isNew}
          busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={async (values) => {
            const ok = await submitEdit(values, editing.isNew, editing.dayIndex);
            if (ok) setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function EditDialog({
  initial,
  isNew,
  busy,
  onCancel,
  onSubmit,
}: {
  initial: {
    time_slot: string;
    title: string;
    location: string;
    activity: string;
    cost: number;
    tip: string;
  };
  isNew: boolean;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (v: {
    time_slot: string;
    title: string;
    location: string;
    activity: string;
    cost: number;
    tip: string;
  }) => void;
}) {
  const [values, setValues] = useState(initial);

  function set<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="no-print fixed inset-0 z-40 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-md rounded-card bg-white p-6 shadow-lg">
        <h3 className="text-base font-semibold">{isNew ? '添加安排' : '编辑安排'}</h3>
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              <span className="mb-1 block text-muted">时间</span>
              <input
                value={values.time_slot}
                onChange={(e) => set('time_slot', e.target.value)}
                placeholder="09:00"
                className="w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-brand"
              />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-muted">花费（元）</span>
              <input
                type="number"
                min={0}
                value={values.cost}
                onChange={(e) => set('cost', Number(e.target.value))}
                className="w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-brand"
              />
            </label>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block text-muted">标题</span>
            <input
              value={values.title}
              onChange={(e) => set('title', e.target.value)}
              className="w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-brand"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-muted">地点</span>
            <input
              value={values.location}
              onChange={(e) => set('location', e.target.value)}
              className="w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-brand"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-muted">安排</span>
            <textarea
              rows={3}
              value={values.activity}
              onChange={(e) => set('activity', e.target.value)}
              className="w-full resize-none rounded-lg border border-line px-2.5 py-2 outline-none focus:border-brand"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-muted">提示</span>
            <input
              value={values.tip}
              onChange={(e) => set('tip', e.target.value)}
              className="w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-brand"
            />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-lg border border-line px-4 py-2 text-sm text-muted hover:border-ink hover:text-ink"
          >
            取消
          </button>
          <button
            disabled={busy}
            onClick={() => onSubmit(values)}
            className="rounded-lg bg-brand px-4 py-2 text-sm text-white disabled:opacity-60"
          >
            {busy ? '保存中…' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
}
