'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getSupabase } from '../../../lib/supabaseClient';

const STATUS_LIST = ['待处理', '处理中', '已完成'];

const statusStyle = {
  待处理: 'bg-amber-100 text-amber-800',
  处理中: 'bg-blue-100 text-blue-800',
  已完成: 'bg-emerald-100 text-emerald-800',
};

export default function ReportDetailPage() {
  const params = useParams();
  const reportId = params ? params.id : '';

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [actionError, setActionError] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);

  const [suggestions, setSuggestions] = useState([]);
  const [aiError, setAiError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!reportId) {
        setLoading(false);
        return;
      }
      const supabase = getSupabase();
      const { data: authData } = await supabase.auth.getUser();
      if (!alive) return;
      if (!authData || !authData.user) {
        window.location.replace('/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('id,display_name,group_code')
        .eq('id', authData.user.id)
        .maybeSingle();
      if (!alive) return;
      if (!profile) {
        window.location.replace('/onboarding');
        return;
      }

      const { data, error } = await supabase
        .from('reports')
        .select('id,reporter_name,area,device,description,status,created_at,updated_at,ai_suggestions,ai_generated_at')
        .eq('id', reportId)
        .maybeSingle();
      if (!alive) return;
      if (error) {
        setPageError('读取报修详情失败：' + error.message);
      } else if (!data) {
        setPageError('这条报修不存在，或者你没有查看它的权限。');
      } else {
        setReport(data);
        if (Array.isArray(data.ai_suggestions)) setSuggestions(data.ai_suggestions);
      }
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [reportId]);

  async function changeStatus(next) {
    if (!report || statusBusy || next === report.status) return;
    setActionError('');
    setStatusBusy(true);
    const { error } = await getSupabase().from('reports').update({ status: next }).eq('id', report.id);
    setStatusBusy(false);
    if (error) {
      setActionError('修改状态失败：' + error.message);
      return;
    }
    setReport({ ...report, status: next });
  }

  async function generateSuggestions() {
    if (!report || aiBusy) return;
    setAiError('');
    setAiBusy(true);
    try {
      const supabase = getSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData && sessionData.session ? sessionData.session.access_token : '';
      if (!token) {
        setAiError('登录状态已失效，请重新登录。');
        return;
      }
      const response = await fetch('/api/ai-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ reportId: report.id }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (Array.isArray(payload.suggestions) && payload.suggestions.length > 0) {
          setSuggestions(payload.suggestions);
        }
        setAiError(payload.error || '暂时无法获取排查建议，请稍后重试。');
        return;
      }
      setSuggestions(payload.suggestions || []);
    } catch (e) {
      setAiError('网络异常，暂时无法获取排查建议，请稍后重试。');
    } finally {
      setAiBusy(false);
    }
  }

  if (loading) {
    return <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center text-sm text-slate-500">正在加载…</div>;
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">报修详情</h1>
        <Link href="/" className="btn-ghost">
          返回列表
        </Link>
      </header>

      {pageError && <div className="card text-sm text-red-700">{pageError}</div>}

      {report && (
        <>
          <section className="card flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={
                  'rounded-full px-2.5 py-0.5 text-xs font-medium ' +
                  (statusStyle[report.status] || 'bg-slate-100 text-slate-600')
                }
              >
                {report.status}
              </span>
              <span className="text-lg font-medium">{report.device}</span>
              <span className="text-sm text-slate-500">{report.area}</span>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">报修人</dt>
                <dd className="mt-0.5">{report.reporter_name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">提交时间</dt>
                <dd className="mt-0.5">{new Date(report.created_at).toLocaleString('zh-CN')}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">故障描述</dt>
                <dd className="mt-0.5 whitespace-pre-wrap leading-relaxed">{report.description}</dd>
              </div>
            </dl>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-sm font-medium text-slate-700">修改处理状态</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {STATUS_LIST.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={statusBusy}
                    onClick={() => changeStatus(s)}
                    className={
                      'rounded-lg px-3 py-1.5 text-sm transition disabled:opacity-60 ' +
                      (report.status === s
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50')
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
              {actionError && <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</div>}
            </div>
          </section>

          <section className="card flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">AI 排查建议</h2>
                <p className="mt-1 text-xs text-slate-500">
                  根据本条的设备和故障描述生成三条建议，只作参考；涉及带电拆机等危险操作请找专专业人士。
                </p>
              </div>
              <button type="button" className="btn-primary" disabled={aiBusy} onClick={generateSuggestions}>
                {aiBusy ? '正在生成…' : suggestions.length > 0 ? '重新生成' : '获取排查建议'}
              </button>
            </div>

            {aiError && <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{aiError}</div>}

            {aiBusy && (
              <div className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
                正在生成，请稍等…
              </div>
            )}

            {!aiBusy && suggestions.length === 0 && !aiError && (
              <p className="text-sm text-slate-500">还没有生成建议。点右上角按钮试一次。</p>
            )}

            {!aiBusy && suggestions.length > 0 && (
              <ol className="flex flex-col gap-2">
                {suggestions.map((item, index) => (
                  <li key={index} className="flex gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm leading-relaxed">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                      {index + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            )}

            {report.ai_generated_at && suggestions.length > 0 && (
              <p className="text-xs text-slate-400">
                建议生成时间：{new Date(report.ai_generated_at).toLocaleString('zh-CN')}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
