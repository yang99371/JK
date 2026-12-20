'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import Nav from '@/components/Nav';

const CITIES = [
  '北京', '上海', '广州', '深圳', '成都', '重庆', '西安', '杭州', '苏州', '南京',
  '厦门', '青岛', '大连', '武汉', '长沙', '昆明', '大理', '丽江', '拉萨', '三亚',
  '桂林', '洛阳', '开封', '郑州', '哈尔滨', '呼和浩特', '乌鲁木齐', '西宁', '银川', '敦煌',
];

const BUDGETS = [
  { label: '经济', value: 2000 },
  { label: '舒适', value: 4000 },
  { label: '品质', value: 8000 },
  { label: '豪华', value: 15000 },
];

const TAGS = ['美食', '自然风光', '人文历史', '亲子', '摄影', '购物', '夜生活'];

const LOADING_LINES = ['正在了解你的目的地', '正在安排每天的路线', '正在核对预算'];

export default function HomePage() {
  const router = useRouter();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [days, setDays] = useState(3);
  const [people, setPeople] = useState(2);
  const [budget, setBudget] = useState(4000);
  const [tags, setTags] = useState<string[]>([]);
  const [preferences, setPreferences] = useState('');

  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const timer = setInterval(() => setStep((s) => (s + 1) % LOADING_LINES.length), 6000);
    return () => clearInterval(timer);
  }, [loading]);

  function toggleTag(tag: string) {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!destination.trim()) {
      setError('请先填写目的地');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination, startDate, days, people, budget, tags, preferences }),
      });

      if (res.status === 401) {
        router.push('/login');
        return;
      }

      const json = await res.json();
      if (!json.ok) {
        setError(json.message || '生成失败，请重试');
        return;
      }
      router.push(`/trips/${json.data.id}`);
    } catch {
      setError('网络异常，请检查连接后重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Nav active="home" />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <section className="pt-4">
            <h1 className="text-3xl font-semibold leading-snug tracking-tight">
              说出想去的地方，
              <br />
              剩下的交给 AI 排
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted">
              填写目的地、天数和偏好，系统调用豆包大模型生成按天分时段的行程，
              包含交通衔接、用餐和预算估算。生成后可逐条修改、分享给同行人、打印成纸质版。
            </p>

            <ul className="mt-8 space-y-3 text-sm text-muted">
              <li className="flex gap-2">
                <span className="text-brand">·</span>按天分时段，每天 4 到 6 个安排，可直接执行
              </li>
              <li className="flex gap-2">
                <span className="text-brand">·</span>结果自动存库，随时回来继续调整
              </li>
              <li className="flex gap-2">
                <span className="text-brand">·</span>可生成公开链接，同行人不用登录也能看
              </li>
            </ul>
          </section>

          <section className="rounded-card border border-line bg-white p-6 shadow-sm">
            <form onSubmit={onSubmit} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium">目的地</label>
                <input
                  list="cities"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="例如：成都"
                  maxLength={20}
                  className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-brand"
                />
                <datalist id="cities">
                  {CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">出发日期</label>
                  <input
                    type="date"
                    value={startDate}
                    min={today}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">天数</label>
                  <select
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-brand"
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {d} 天
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">人数</label>
                <select
                  value={people}
                  onChange={(e) => setPeople(Number(e.target.value))}
                  className="w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-brand"
                >
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((p) => (
                    <option key={p} value={p}>
                      {p} 人
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">预算档位</label>
                <div className="grid grid-cols-4 gap-2">
                  {BUDGETS.map((b) => (
                    <button
                      key={b.value}
                      type="button"
                      onClick={() => setBudget(b.value)}
                      className={`rounded-lg border px-2 py-2 text-sm transition ${
                        budget === b.value
                          ? 'border-brand bg-brand/5 font-medium text-brand'
                          : 'border-line text-muted hover:border-ink hover:text-ink'
                      }`}
                    >
                      {b.label}
                      <span className="mt-0.5 block text-[11px] opacity-70">
                        {b.value} 元
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">偏好（可多选）</label>
                <div className="flex flex-wrap gap-2">
                  {TAGS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleTag(t)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition ${
                        tags.includes(t)
                          ? 'border-brand bg-brand/5 font-medium text-brand'
                          : 'border-line text-muted hover:border-ink hover:text-ink'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">补充要求</label>
                <textarea
                  value={preferences}
                  onChange={(e) => setPreferences(e.target.value)}
                  rows={3}
                  maxLength={200}
                  placeholder="例如：不想爬山、每天步行不超过一万步"
                  className="w-full resize-none rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-brand"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-brand py-3 text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? '正在规划中…' : '生成行程'}
              </button>

              {loading && (
                <div className="space-y-2 rounded-lg bg-gray-50 p-4">
                  {LOADING_LINES.map((line, i) => (
                    <p
                      key={line}
                      className={`text-sm transition ${
                        i === step ? 'font-medium text-ink' : 'text-muted/60'
                      }`}
                    >
                      {i < step ? '已完成：' : i === step ? '进行中：' : '等待中：'}
                      {line}
                    </p>
                  ))}
                  <p className="pt-1 text-xs text-muted">首次生成通常需要 15 到 40 秒，请不要关闭页面</p>
                </div>
              )}
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
