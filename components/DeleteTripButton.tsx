'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function DeleteTripButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (busy) return;
    if (!window.confirm('删除后不可恢复，确定删除这份行程吗？')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/trips/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.ok) {
        window.alert(json.message || '删除失败');
        return;
      }
      router.refresh();
    } catch {
      window.alert('网络异常，删除失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={onDelete}
      disabled={busy}
      className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
    >
      {busy ? '删除中' : '删除'}
    </button>
  );
}
