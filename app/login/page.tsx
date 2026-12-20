'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { getBrowserSupabase } from '@/lib/supabase/client';

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-muted">加载中…</div>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/trips';

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setMessage('');

    if (!email.includes('@')) {
      setError('请输入正确的邮箱地址');
      return;
    }
    if (password.length < 6) {
      setError('密码至少 6 位');
      return;
    }

    setLoading(true);
    try {
      const supabase = getBrowserSupabase();

      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) {
          setError(error.message.includes('already') ? '该邮箱已注册，请直接登录' : error.message);
          return;
        }
        if (!data.session) {
          setMessage('注册成功，请到邮箱点击验证链接后再登录');
          setMode('login');
          return;
        }
        router.push(next);
        router.refresh();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message.includes('Invalid') ? '邮箱或密码不正确' : error.message);
        return;
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-2xl font-semibold tracking-tight">AI 旅行计划生成器</h1>
        <p className="mt-2 text-center text-sm text-muted">
          {mode === 'login' ? '登录后即可生成并保存行程' : '注册一个账号，邮箱需能接收验证邮件'}
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-card border border-line bg-white p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 6 位"
              className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-brand"
            />
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          {message && (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand py-2.5 text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {loading ? '处理中…' : mode === 'login' ? '登录' : '注册'}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError('');
              setMessage('');
            }}
            className="w-full text-center text-sm text-muted hover:text-ink"
          >
            {mode === 'login' ? '没有账号？去注册' : '已有账号？去登录'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          登录遇到问题可在 Supabase 后台 Authentication 中关闭邮箱验证
        </p>
      </div>
    </div>
  );
}
