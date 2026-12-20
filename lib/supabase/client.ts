import { createBrowserClient } from '@supabase/ssr';

let cached: ReturnType<typeof createBrowserClient> | null = null;

// 浏览器端客户端：懒加载，避免在构建期（缺少环境变量时）直接抛错
export function getBrowserSupabase() {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('缺少 Supabase 环境变量，请检查 .env.local 配置');
  }
  cached = createBrowserClient(url, key);
  return cached;
}
