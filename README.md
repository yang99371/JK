# AI 旅行计划生成器

填写目的地、天数、人数、预算与偏好，调用豆包大模型生成按天分时段的可执行行程，结果存入 Supabase，支持在线编辑、公开分享与 A4 打印。

技术栈：Next.js 14（App Router）+ TypeScript + Tailwind CSS + Supabase（Auth / Postgres / RLS）+ 豆包大模型（火山方舟 Ark）+ GitHub + Vercel。

## 功能

- 邮箱密码注册与登录（Supabase Auth）
- 行程生成：结构化 JSON 输出、zod 校验、解析失败自动重试
- 行程落库：三张表 + 外键级联 + 行级安全（RLS）
- 在线编辑：改标题、改单项、增删安排
- 公开分享：`/share/[id]` 未登录可访问，由 RLS 控制可见性
- A4 打印：按天分页、隐藏按钮、去掉界面元素
- 兜底降级：AI 超时或密钥异常时生成可编辑的示例行程，页面不白屏

## 本地启动

```bash
npm install
cp .env.local.example .env.local   # Windows 可手动复制并重命名
# 填入四个环境变量后：
npm run dev
```

访问 http://localhost:3000

## 环境变量

| 变量 | 说明 | 是否暴露给浏览器 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目地址 | 是 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase 匿名密钥（受 RLS 约束） | 是 |
| `ARK_API_KEY` | 火山方舟 API Key | 否，仅服务端 |
| `ARK_MODEL_ID` | 推理接入点 ID，形如 `ep-...` | 否，仅服务端 |

## 数据库

在 Supabase 控制台 -> SQL Editor 中执行 `supabase/schema.sql`，一次执行即可建表、建索引、建触发器并开启 RLS。脚本可重复执行。

## 目录结构

```
app/
  api/
    generate/route.ts            生成行程（调豆包 + 落库）
    trips/route.ts               我的行程列表
    trips/[id]/route.ts          单个行程读取 / 更新 / 删除
    trips/[id]/items/route.ts    新增条目
    trips/[id]/items/[itemId]/route.ts  更新 / 删除条目
  page.tsx                       首页生成表单
  login/page.tsx                 登录注册
  trips/page.tsx                 行程列表
  trips/[id]/page.tsx            行程详情（可编辑）
  share/[id]/page.tsx            公开只读页
components/
  Nav.tsx / TripView.tsx / DeleteTripButton.tsx
lib/
  ark.ts            豆包调用、JSON 剥离、校验、重试
  fallback.ts       兜底示例行程
  schema.ts         zod 校验
  supabase/         浏览器端 / 服务端客户端与 session 刷新
supabase/schema.sql 建表与 RLS 脚本
middleware.ts       每次请求刷新登录态
```

## 部署到 Vercel

1. 推送到 GitHub：

```bash
git init
git add .
git commit -m "feat: AI 旅行计划生成器"
git branch -M main
git remote add origin https://github.com/<你的用户名>/ai-trip-planner.git
git push -u origin main
```

2. Vercel 用 GitHub 账号登录，Add New Project，导入该仓库，框架自动识别为 Next.js，构建命令保持默认。
3. 在 Environment Variables 中把四个变量分别填到 Production、Preview、Development 三个环境。
4. 部署完成后，回到 Supabase 的 Authentication -> URL Configuration：Site URL 填 Vercel 生产域名，Redirect URLs 同时加上 `http://localhost:3000/**` 和 `https://<你的域名>/**`。
5. 修改环境变量后必须 Redeploy 才生效。

## 安全说明

- `ARK_API_KEY` 只在 `app/api/**` 的服务端 Route Handler 中读取，不带 `NEXT_PUBLIC_` 前缀，不会进入浏览器包。
- 三张表均开启 RLS：`trips` 只能读写本人数据，公开分享依赖 `is_public = true` 的 select 策略；`trip_items` 通过所属行程反查归属。
- 所有写接口在应用层再做一次 `user_id = 当前用户` 校验，与 RLS 形成双重保护。
