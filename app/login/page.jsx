'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getSupabase, isDemoMode } from '../../lib/supabaseClient';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../../lib/demoStore';

export default function LoginPage() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState(isDemoMode ? DEMO_EMAIL : '');
  const [password, setPassword] = useState(isDemoMode ? DEMO_PASSWORD : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('请填写邮箱和密码');
      return;
    }
    if (password.length < 6) {
      setError('密码至少 6 位');
      return;
    }
    setBusy(true);
    const supabase = getSupabase();
    const result =
      mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password });
    setBusy(false);
    if (result.error) {
      setError(result.error.message || '操作失败，请稍后重试');
      return;
    }
    window.location.replace('/');
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">智能报修小助手</h1>
        <p className="mt-1 text-sm text-slate-500">登录后只能看到自己小组的报修单。</p>
      </div>

      {isDemoMode && (
        <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          当前是演示模式（未配置 Supabase）：数据只保存在本机浏览器。
          已预置账号 {DEMO_EMAIL} / {DEMO_PASSWORD}，也可以直接注册新账号体验加入小组流程。
        </div>
      )}

      <form className="card flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">邮箱</span>
          <input
            className="input"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">密码</span>
          <input
            className="input"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            placeholder="至少 6 位"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? '处理中…' : mode === 'signin' ? '登录' : '注册并登录'}
        </button>

        <button
          type="button"
          className="text-sm text-slate-500 hover:text-slate-900"
          onClick={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setError('');
          }}
        >
          {mode === 'signin' ? '还没有账号？去注册' : '已经有账号？去登录'}
        </button>
      </form>

      <p className="text-center text-xs text-slate-400">
        <Link href="/" className="hover:text-slate-600">
          返回首页
        </Link>
      </p>
    </main>
  );
}
