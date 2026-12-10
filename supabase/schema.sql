-- 智能报修小助手 · 建表与权限规则
-- 在新 Supabase 项目的 SQL Editor 里整段执行一次即可。
-- 说明：新版 Supabase 已内置 gen_random_uuid()，不需要也不应该再显式创建 pgcrypto 扩展。

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  group_code text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_name text not null,
  area text not null,
  device text not null,
  description text not null,
  status text not null default '待处理' check (status in ('待处理', '处理中', '已完成')),
  group_code text not null,
  created_by uuid not null references auth.users (id) on delete cascade,
  ai_suggestions jsonb,
  ai_generated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reports_group_created_idx on public.reports (group_code, created_at desc);

alter table public.profiles enable row level security;
alter table public.reports enable row level security;

-- 每个人只能读写自己的档案
create policy "读自己的档案" on public.profiles for select using (auth.uid() = id);
create policy "建自己的档案" on public.profiles for insert with check (auth.uid() = id);
create policy "改自己的档案" on public.profiles for update using (auth.uid() = id);

-- 报修：只看本组、只提本组、只改本组
create policy "只看本组报修" on public.reports for select using (
  group_code = (select p.group_code from public.profiles p where p.id = auth.uid())
);

create policy "只提本组报修" on public.reports for insert with check (
  created_by = auth.uid()
  and group_code = (select p.group_code from public.profiles p where p.id = auth.uid())
);

create policy "只改本组报修" on public.reports for update using (
  group_code = (select p.group_code from public.profiles p where p.id = auth.uid())
) with check (
  group_code = (select p.group_code from public.profiles p where p.id = auth.uid())
);

-- 更新时自动维护 updated_at
create or replace function public.touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists reports_touch_updated_at on public.reports;
create trigger reports_touch_updated_at
before update on public.reports
for each row execute function public.touch_updated_at();
