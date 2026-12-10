# 部署与交接指南（docs/deploy-guide.md）

> 这份是给「在老师那边的电脑上把网站跑起来」用的操作单。按顺序做，每一步都有验证方法；卡住了就停下，把报错原文发群里，不要连着重试。

## 0. 先确认四样东西

| 要素 | 现在有没有 | 说明 |
| --- | --- | --- |
| GitHub 仓库 | 有 | `tianzhiyaun04/smart-repair-team01`，代码在 `work` 分支 |
| Supabase 项目 | 没有 | 第 2 步现场建，约 5 分钟 |
| Vercel 账号 | 没有 | 第 3 步用 GitHub 登录即可 |
| AI 密钥 | 待老师提供 | 不填也能部署，只是 AI 建议会提示「暂不可用」 |

## 1. 确认仓库和分支

1. 浏览器打开仓库，确认右上角能看到 `main` 和 `work` 两个分支。
2. 代码在 `work`，`main` 目前只有 README。所以第一次部署时 **Production Branch 选 `work`**，否则会构建出一个空项目。
3. 等两人把验收表里的「未测」项补完，再把 `work → main` 的发布 PR 合并，之后把 Production Branch 改回 `main`。

## 2. 建 Supabase 数据库

1. 打开 supabase.com，用 GitHub 登录 → New project。
2. 名称填 `smart-repair`，数据库密码点「Generate a password」并**存到本地密码本**，Region 选 `Southeast Asia (Singapore)`。
3. 建好后进入 Project Settings → API，复制两个值：
   - `Project URL` → 对应 `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → 对应 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` 不要用、不要填、不要发给任何人。
4. 左侧 SQL Editor → New query，把仓库里 `supabase/schema.sql` 的内容整段粘贴进去 → Run。看到 `Success. No rows returned` 即成功。
5. 左侧 Authentication → Users → Add user，建两个测试账号（例如 `test-a@example.com`、`test-b@example.com`），勾选 Auto Confirm。密码当场记录，不写进报告和截图。
6. 验证：SQL Editor 执行 `select count(*) from public.tickets;` 返回 0，说明表和权限规则都在。

## 3. 部署到 Vercel

1. vercel.com 用 GitHub 登录 → Add New → Project → 选中 `smart-repair-team01` → Import。
2. Framework Preset 会自动识别为 Next.js，构建命令和输出目录都不用改。
3. 展开 Environment Variables，逐条添加（Production、Preview、Development 三个环境都勾上）：

| 变量名 | 值 | 备注 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 的 Project URL | 公开可见，写在浏览器里也安全 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase 的 anon key | 公开可见，靠 RLS 保护数据 |
| `AI_API_KEY` | 老师提供的密钥 | 服务端专用，**绝不能加 `NEXT_PUBLIC_` 前缀** |
| `AI_BASE_URL` | 例如 `https://api.openai.com/v1` | 用兼容 OpenAI 协议的服务时改成对应地址 |
| `AI_MODEL` | 例如 `gpt-4o-mini` | 老师指定哪个就填哪个 |

4. 点 Deploy，等状态变成 Ready，点开域名。
5. 验证：
   - 首页不再出现黄色「演示模式」提示 → 说明数据库接上了；
   - 用 test-a 登录，第一次会要求填显示名和小组代码，两个人都填 `team-01`；
   - 提交一条报修，换 test-b 登录能看到同一条 → 共享生效；
   - 退出登录后手动访问 `/` → 会被跳回登录页 → 权限生效。
6. 改了环境变量必须 Redeploy 才会生效，改完要重新点一次部署。

## 4. 自定义域名：CNAME 和 TXT 记录

如果老师给了一个域名（例如 `repair.example.edu.cn`），在 Vercel 项目 → Settings → Domains → Add 输入域名，Vercel 会给出一组待添加的 DNS 记录，照着填到域名管理后台即可。

| 记录类型 | 主机记录（Host） | 记录值（Value） | 用途 |
| --- | --- | --- | --- |
| CNAME | `repair`（或 `www`） | `cname.vercel-dns.com` | 把域名指向 Vercel 的服务器 |
| TXT | `_vercel` | `vc-domain-verify=repair.example.edu.cn,xxxxxxxx` | 证明域名归你所有 |

注意：

- 上面 TXT 的值里 `xxxxxxxx` 是 Vercel 生成的一串字符，**必须用页面上显示的那一串**，不能照抄本文件。
- 根域名（如 `example.edu.cn` 本身）不能填 CNAME，只能用 Vercel 给的 A 记录（通常是 `76.76.21.21`），以页面提示为准。
- 记录添加后生效一般 10 分钟到 24 小时，Vercel 的 Domains 页面会显示 Valid Configuration 才算成功。
- 校园网如果统一由信息中心管 DNS，就把这张表原样发给管理员，不要自己反复试。

## 5. 常见问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 部署成功但页面是 README | Production Branch 选成了 `main` | 改成 `work` 后 Redeploy |
| 首页一直有黄色「演示模式」提示 | 两个 `NEXT_PUBLIC_` 变量没填或拼错 | 检查变量名，改完必须 Redeploy |
| 登录提示 Invalid login credentials | 账号没建或没勾 Auto Confirm | 回 Supabase Authentication 补建 |
| 两人看不到彼此的报修 | 小组代码填得不一样 | 都填 `team-01`，重新登录 |
| AI 提示「暂时无法获取」 | 没有密钥、额度用尽或模型名写错 | 看 Vercel → Deployments → Functions 日志里的第一条错误 |
| 构建失败 | 环境变量有非法字符（如多余空格、引号） | 删掉重填，只留值本身 |

## 6. 交给老师看什么

1. 仓库链接 + 分支（`work` 是集成版本，`main` 是验收后的交付版本）。
2. 正式网址和一条真实报修的编号，方便对方自己点开看。
3. 发布 PR 与验收记录 `docs/test-record.md`，上面写清哪几项是「未测」。
4. 私密内容一律不进报告：数据库密码、anon key、AI 密钥、测试账号密码。

> 现在的状态：代码和文档已就绪、本地构建通过；数据库与 Vercel 需要在部署现场按上面步骤创建。部署后把网址回填到 `docs/final-report.md` 的「线上地址」一栏。