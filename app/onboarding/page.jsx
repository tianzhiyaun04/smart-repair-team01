'use client';

import { useEffect, useState } from 'react';
import { getSupabase } from '../../lib/supabaseClient';

export default function OnboardingPage() {
  const [displayName, setDisplayName] = useState('');
  const [groupCode, setGroupCode] = useState('team-01');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const supabase = getSupabase();
      const { data } = await supabase.auth.getUser();
      if (!alive) return;
      if (!data || !data.user) {
        window.location.replace('/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('id,display_name,group_code')
        .eq('id', data.user.id)
        .maybeSingle();
      if (!alive) return;
      if (profile) {
        window.location.replace('/');
        return;
      }
      setChecking(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const name = displayName.trim();
    const code = groupCode.trim();
    if (!name) {
      setError('请填写显示名');
      return;
    }
    if (!code) {
      setError('请填写小组代码');
      return;
    }

    setBusy(true);
    const supabase = getSupabase();
    const { data } = await supabase.auth.getUser();
    if (!data || !data.user) {
      setBusy(false);
      window.location.replace('/login');
      return;
    }

    const { error: insertError } = await supabase
      .from('profiles')
      .insert({ id: data.user.id, display_name: name, group_code: code });
    setBusy(false);
    if (insertError) {
      setError('加入小组失败：' + insertError.message);
      return;
    }
    window.location.replace('/');
  }

  if (checking) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-16 text-center text-sm text-slate-500">正在检查账号…</div>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">加入小组</h1>
        <p className="mt-1 text-sm text-slate-500">这一步只需要填一次，以后直接进列表页。</p>
      </div>

      <form className="card flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">显示名</span>
          <input
            className="input"
            placeholder="例如：张同学"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">小组代码</span>
          <input
            className="input"
            placeholder="例如：team-01"
            value={groupCode}
            onChange={(e) => setGroupCode(e.target.value)}
          />
          <span className="text-xs text-slate-400">两个组员必须填同一个代码，才能看到同一批报修。</span>
        </label>

        {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? '保存中…' : '加入小组'}
        </button>
      </form>
    </main>
  );
}
