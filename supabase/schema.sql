-- ============================================================
-- AI 旅行计划生成器  数据库初始化脚本
-- 在 Supabase 控制台 -> SQL Editor 中一次性执行，可重复执行不报错
-- ============================================================

-- ---------- 1. 用户资料表 ----------
-- 与 Supabase Auth 的认证用户一对一，删用户时资料一并删除
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- ---------- 2. 行程主表 ----------
-- budget_json 存预算明细，is_public 控制是否生成公开分享链接
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  destination text not null,
  start_date date,
  days int not null check (days > 0 and days <= 30),
  people int not null default 1,
  budget int,
  tags text[] not null default '{}',
  preferences text,
  summary text,
  budget_json jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 3. 行程条目表 ----------
-- day_index 表示第几天（从 1 开始），sort_order 决定当天先后顺序
create table if not exists public.trip_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  day_index int not null,
  sort_order int not null default 0,
  time_slot text,
  title text,
  location text,
  activity text,
  cost numeric default 0,
  tip text
);

-- ---------- 4. 索引 ----------
-- 列表页按 user_id + 创建时间倒序查询，详情页按 trip_id + 天 + 顺序查询
create index if not exists idx_trips_user_created on public.trips (user_id, created_at desc);
create index if not exists idx_trip_items_trip_day on public.trip_items (trip_id, day_index, sort_order);

-- ---------- 5. 更新时间触发器 ----------
create or replace function public.touch_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_trips_updated_at on public.trips;
create trigger trg_trips_updated_at
before update on public.trips
for each row execute function public.touch_updated_at();

-- ---------- 6. 开启行级安全 ----------
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_items enable row level security;

-- ---------- 7. profiles 策略 ----------
-- 只允许本人读写自己的资料，挡住通过接口读取他人昵称、头像的行为
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------- 8. trips 策略 ----------
-- 读：本人行程 或 已开启分享的行程（后者供未登录访客阅读）
drop policy if exists "trips_select_own_or_public" on public.trips;
create policy "trips_select_own_or_public" on public.trips
  for select using (auth.uid() = user_id or is_public = true);

-- 写：必须登录且 user_id 就是自己，挡住伪造他人 user_id 插入数据
drop policy if exists "trips_insert_own" on public.trips;
create policy "trips_insert_own" on public.trips
  for insert with check (auth.uid() = user_id);

-- 改：只能改自己的，且改完不能把 user_id 改成别人（using + with check 双重限制）
drop policy if exists "trips_update_own" on public.trips;
create policy "trips_update_own" on public.trips
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 删：只能删自己的行程，条目靠外键级联删除
drop policy if exists "trips_delete_own" on public.trips;
create policy "trips_delete_own" on public.trips
  for delete using (auth.uid() = user_id);

-- ---------- 9. trip_items 策略 ----------
-- 条目本身没有 user_id，通过所属行程反查归属，避免绕过主表权限
drop policy if exists "items_select_by_trip" on public.trip_items;
create policy "items_select_by_trip" on public.trip_items
  for select using (
    exists (
      select 1 from public.trips t
      where t.id = trip_items.trip_id
        and (t.user_id = auth.uid() or t.is_public = true)
    )
  );

drop policy if exists "items_write_own_trip" on public.trip_items;
create policy "items_write_own_trip" on public.trip_items
  for all using (
    exists (
      select 1 from public.trips t
      where t.id = trip_items.trip_id and t.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.trips t
      where t.id = trip_items.trip_id and t.user_id = auth.uid()
    )
  );

-- ============================================================
-- 验证方法（在 SQL Editor 里跑，返回行数即可判断权限是否生效）
-- 1) 用未登录的 anon key 直接查 trips，应当只能看到 is_public = true 的记录
-- 2) 登录 A 账号，尝试 update trips set title = 'x' where user_id <> auth.uid()，
--    预期影响 0 行，说明 update 策略生效
-- 3) 删除一个 trips 记录，再查 trip_items，应当查不到残留条目，
--    说明 on delete cascade 生效
-- ============================================================
