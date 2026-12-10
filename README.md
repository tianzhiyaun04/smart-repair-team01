# 智能报修小助手（team-01）

练习四「协作开发」的交付仓库：用 Next.js + Supabase 做一个小组内部的报修小助手，支持提交报修、跟踪状态、按状态筛选，并根据设备与故障描述生成三条 AI 排查建议。

- 技术栈：Next.js 14（App Router）+ Tailwind CSS + Supabase（Auth + Postgres + RLS）+ Vercel
- 小组代码（应用内）：`team-01`
- 线上地址：见下方「部署」一节
- 部署操作单：见 **[docs/deploy-guide.md](docs/deploy-guide.md)**（含建库、环境变量、自定义域名的 CNAME / TXT 记录、常见报错）

## 一、完成的功能

| 编号 | 功能 | 对应文件 |
| --- | --- | --- |
| F1 | 邮箱密码登录；未登录访问任何页面自动跳登录页 | `app/login/page.jsx` |
| F2 | 首次登录填写显示名 + 小组代码，加入后不再询问 | `app/onboarding/page.jsx` |
| F3 | 新建报修：报修人/办公区/设备/故障描述四项必填，描述少于 5 字不给提交 | `app/reports/new/page.jsx` |
| F4 | 列表：按提交时间倒序、状态彩色标签、「全部/待处理/处理中/已完成」筛选 | `app/page.jsx` |
| F5 | 详情：看全文、切换三个状态、失败有提示 | `app/reports/[id]/page.jsx` |
| F6 | AI 建议：服务端校验身份、生成三条安全建议、随报修保存、失败不丢已有建议 | `app/api/ai-suggest/route.js` |
| F7 | 权限：每人只看得到本组报修（Supabase RLS） | `supabase/schema.sql` |

## 二、本地运行

```bash
npm install
cp .env.example .env.local   # 填入 Supabase 的 URL 与 anon key
npm run dev                  # 打开 http://localhost:3000
```

数据库：在新 Supabase 项目的 SQL Editor 里把 `supabase/schema.sql` 整段执行一次。

### 没配置 Supabase 时是「演示模式」

`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` 为空时，应用不会报错，而是用浏览器 localStorage 模拟同一套接口（登录、加入小组、报修、筛选、状态切换都能点通），页面上会有黄色提示。预置账号：`demo@team01.test` / `123456`。

演示模式只是为了在没有数据库时也能看页面，**不能代替真实的跨账号权限测试**，验收表里相关项目会写清楚。

## 三、目录结构

```
app/
  page.jsx                 报修列表 + 状态筛选
  login/page.jsx           登录 / 注册
  onboarding/page.jsx      首次加入小组
  reports/new/page.jsx     新建报修
  reports/[id]/page.jsx    报修详情 + AI 建议
  api/ai-suggest/route.js  AI 建议服务（服务端）
lib/
  supabaseClient.js        真实 Supabase 客户端 / 演示模式切换
  demoStore.js             演示模式下的本地数据层
supabase/schema.sql        建表 + RLS 权限规则
docs/                      分工卡、AI 约定卡、验收记录、最终报告、部署指南
```

## 四、分支与提交约定

- `main`：可交付版本
- `work`：集成与试运行
- 单个功能从最新 `work` 开分支，完成后开 PR，PR 正文写清楚做了什么、怎么验、哪些没做

## 五、部署

1. Vercel 导入本仓库；**Production Branch 先选 `work`**（`main` 目前只有 README，选它会构建出一个空项目）。
2. Environment Variables 填：`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`、`AI_API_KEY`、`AI_BASE_URL`、`AI_MODEL`。
3. Deploy；改过环境变量必须 Redeploy 才生效。
4. 验收通过后把 `work → main` 的发布 PR 合并，再把 Production Branch 改回 `main`。

> `AI_API_KEY` 只在服务端使用，不要加 `NEXT_PUBLIC_` 前缀，也不要写进仓库。

逐步细节与常见报错处理见 [docs/deploy-guide.md](docs/deploy-guide.md)。