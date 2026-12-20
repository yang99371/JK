'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getBrowserSupabase } from '@/lib/supabase/client';

export default function Nav({ active }: { active?: 'home' | 'trips' }) {
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    try {
      const supabase = getBrowserSupabase();
      supabase.auth.getUser().then(({ data }) => {
        if (cancelled) return;
        setEmail(data.user?.email ?? null);
        setReady(true);
      });
    } catch {
      setReady(true);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  async function signOut() {
    try {
      await getBrowserSupabase().auth.signOut();
    } finally {
      window.location.href = '/';
    }
  }

  return (
    <header className="no-print border-b border-line bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          AI 旅行计划生成器
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link
            href="/"
            className={active === 'home' ? 'font-medium text-brand' : 'text-muted hover:text-ink'}
          >
            生成行程
          </Link>
          <Link
            href="/trips"
            className={active === 'trips' ? 'font-medium text-brand' : 'text-muted hover:text-ink'}
          >
            我的行程
          </Link>
          {ready && email ? (
            <span className="flex items-center gap-3">
              <span className="hidden text-muted sm:inline">{email}</span>
              <button
                onClick={signOut}
                className="rounded-lg border border-line px-3 py-1.5 text-muted hover:border-ink hover:text-ink"
              >
                退出
              </button>
            </span>
          ) : ready ? (
            <Link
              href="/login"
              className="rounded-lg bg-brand px-3 py-1.5 text-white hover:opacity-90"
            >
              登录
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
