# 分工卡（docs/team-plan.md）

> 本练习原设计是两人一组（A：页面与上线；B：数据与 AI）。本组确认由一人独立完成，一人同时承担 A、B 两个角色，下面按角色拆开写，方便对照评分项。

## 一、成员与模块

| 角色 | 负责模块 | 主要文件 |
| --- | --- | --- |
| A（页面与上线） | 登录页、新建报修表单、列表与状态筛选、详情与状态切换、AI 建议的显示与交互、Vercel 部署 | `app/page.jsx`、`app/reports/new/page.jsx`、`app/reports/[id]/page.jsx`、`app/login/page.jsx` |
| B（数据与 AI） | 登录与账号、加入小组、报修保存与查询、同组权限、AI 服务、数据库结构与权限规则 | `supabase/schema.sql`、`app/api/ai-suggest/route.js`、`app/onboarding/page.jsx`、`lib/supabaseClient.js`、`lib/demoStore.js` |

实际执行人：本人（GitHub：tianzhiyaun04）。

## 二、公共文件（角色切换时要先确认再改）

- `README.md`
- `package.json`（新增依赖先想清楚，避免两套方案同时引入）
- `docs/` 下的全部文档
- `.env.example`
- `app/layout.jsx`、`app/globals.css`

## 三、页面与数据的接口边界

- 页面只读写 `reports` 表，字段：`id`、`reporter_name`、`area`、`device`、`description`、`status`、`group_code`、`created_by`、`created_at`、`updated_at`、`ai_suggestions`、`ai_generated_at`。
- 页面不直接持有 AI 密钥，只调用 `POST /api/ai-suggest`，请求体 `{ reportId }`，返回 `{ suggestions: [三条] }` 或 `{ error }`（可能同时带 `suggestions`）。
- 状态值固定为 `待处理`、`处理中`、`已完成`，新增状态属于需求变更，要重新过一遍验收。

## 四、各阶段完成标准

| 阶段 | 完成标准 |
| --- | --- |
| 框架 | 页面能打开，没配置数据库时有演示模式兼容，不至于白屏 |
| 页面 | 四项必填提示有效，列表与详情可打开，状态按钮能改状态 |
| 数据 | 登录可用，保存后刷新可见，不同小组互不可见，未登录不能读写 |
| AI | 三条建议能生成、能显示、能保存；失败有提示且不丢已有建议 |
| 需求变更 | 状态筛选可用，刷新后回到「全部」 |
| 发布 | 全部验收项通过（未测项要写明），PR 合入 main，线上可打开 |

## 五、交接规则（单人也要遵守的部分）

1. 一个任务一个分支，不在旧分支上继续堆无关改动。
2. 开 PR 时正文写清楚：做了什么、怎么验、过了哪些检查、还差什么。
3. 验收必须真的点一遍；没测的写「未测」，不能凭代码推断写「通过」。
4. 有改动就重测受影响的项，旧结论不能直接沿用。

## 六、任务进度

| 序号 | 任务 | 承担角色 | 实际分支 / 提交 | 状态 |
| --- | --- | --- | --- | --- |
| 01 | 建仓库与项目骨架 | A、B | `work`（commit `1bd84f8`） | 已完成 |
| 02 | 登录、加入小组、页面骨架 | A、B | `work`（commit `707603a`） | 已完成 |
| 03 | 新建报修表单与必填提醒 | A | `work`（commit `707603a`） | 已完成 |
| 04 | 列表与状态筛选 | A | `work`（commit `707603a`） | 已完成 |
| 05 | 详情与状态切换 | A | `work`（commit `707603a`） | 已完成 |
| 06 | 数据库建表与 RLS 权限规则 | B | `work`（commit `1bd84f8`） | 已完成 |
| 07 | AI 建议服务（服务端） | B | `work`（commit `be0cb35`） | 已完成 |
| 08 | 构建验证与验收记录 | A、B | `work` | 进行中 |
| 09 | 部署（Supabase + Vercel），步骤见 `docs/deploy-guide.md` | A | 现场操作 | 待办 |
| 10 | 验收后创建 work → main 发布 PR | A | 待建 | 待办 |

## 七、需求变更记录

| 变更 | 来源 | 结论 | 影响文件 |
| --- | --- | --- | --- |
| 列表按处理状态筛选 | 练习第六阶段的新需求 | 筛选项放列表上方，选「全部」恢复完整列表；不做地址栏持久化，刷新回到「全部」，并在页面上写明，避免被当成 bug | `app/page.jsx` |