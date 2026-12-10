'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabase, hasSupabaseEnv, isDemoMode } from '../lib/supabaseClient';

const FILTERS = ['全部', '待处理', '处理中', '已完成'];

const statusStyle = {
  待处理: 'bg-amber-100 text-amber-800',
  处理中: 'bg-blue-100 text-blue-800',
  已完成: 'bg-emerald-100 text-emerald-800',
};

function StatusBadge({ status }) {
  return (
    <span className={'rounded-full px-2.5 py-0.5 text-xs font-medium ' + (statusStyle[status] || 'bg-slate-100 text-slate-600')}>
      {status}
    </span>
  );
}

export default function ReportListPage() {
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('全部');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 第一步：确认登录且已加入小组
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!hasSupabaseEnv && !isDemoMode) {
        setError('站点还没有配置 Supabase 连接信息。');
        setLoading(false);
        return;
      }
      const supabase = getSupabase();
      const { data } = await supabase.auth.getUser();
      if (!alive) return;
      if (!data || !data.user) {
        window.location.replace('/login');
        return;
      }
      const { data: p, error: pErr } = await supabase
        .from('profiles')
        .select('id,display_name,group_code')
        .eq('id', data.user.id)
        .maybeSingle();
      if (!alive) return;
      if (pErr) {
        setError('读取个人信息失败：' + pErr.message);
        setLoading(false);
        return;
      }
      if (!p) {
        window.location.replace('/onboarding');
        return;
      }
      setProfile(p);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 第二步：按筛选条件读取本组报修
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      setLoading(true);
      setError('');
      let query = getSupabase()
        .from('reports')
        .select('id,reporter_name,area,device,description,status,created_at,ai_suggestions')
        .order('created_at', { ascending: false });
      if (filter !== '全部') query = query.eq('status', filter);
      const { data, error: e } = await query;
      if (!alive) return;
      if (e) setError('读取报修列表失败：' + e.message);
      setReports(data || []);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [ready, filter]);

  async function logout() {
    try {
      await getSupabase().auth.signOut();
    } finally {
      window.location.replace('/login');
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-5 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">智能报修小助手</h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile ? `${profile.display_name} · 小组 ${profile.group_code}` : '正在读取账号信息…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/reports/new" className="btn-primary">
            新建报修
          </Link>
          <button type="button" onClick={logout} className="btn-ghost">
            退出登录
          </button>
        </div>
      </header>

      {isDemoMode && (
        <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          演示模式：未配置 Supabase，下面的报修数据只保存在本机浏览器。配置 .env.local 后会自动切到真实数据库。
        </div>
      )}

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={
                  'rounded-lg px-3 py-1.5 text-sm transition ' +
                  (filter === f
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50')
                }
              >
                {f}
              </button>
            ))}
          </div>
          <span className="text-sm text-slate-500">
            共 {reports.length} 条{filter === '全部' ? '' : `「${filter}」报修`}
          </span>
        </div>

        <p className="mt-3 text-xs text-slate-400">刷新页面会回到「全部」，这是本练习约定的默认行为。</p>

        {error && <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <div className="mt-4 divide-y divide-slate-100">
          {loading && <div className="py-10 text-center text-sm text-slate-500">正在加载…</div>}

          {!loading && reports.length === 0 && !error && (
            <div className="py-12 text-center text-sm text-slate-500">
              这个筛选条件下还没有报修。点右上角「新建报修」提一条试试。
            </div>
          )}

          {!loading &&
            reports.map((r) => (
              <Link
                key={r.id}
                href={`/reports/${r.id}`}
                className="-mx-2 flex flex-col gap-2 rounded-lg px-2 py-4 transition hover:bg-slate-50"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  <span className="text-sm font-medium text-slate-900">{r.device}</span>
                  <span className="text-sm text-slate-400">{r.area}</span>
                  {r.ai_suggestions && r.ai_suggestions.length > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">已有建议</span>
                  )}
                </div>
                <p className="clamp-2 text-sm text-slate-600">{r.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                  <span>报修人：{r.reporter_name}</span>
                  <span>{new Date(r.created_at).toLocaleString('zh-CN')}</span>
                </div>
              </Link>
            ))}
        </div>
      </section>
    </div>
  );
}
