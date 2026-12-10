'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabase, hasSupabaseEnv } from '../../../lib/supabaseClient';

const AREAS = ['一号办公区', '二号办公区', '三号办公区', '会议室', '前台'];
const DEVICES = ['打印机', '复印机', '台式电脑', '笔记本', '投影仪', '网络设备', '其他'];

export default function NewReportPage() {
  const [reporterName, setReporterName] = useState('');
  const [area, setArea] = useState(AREAS[0]);
  const [device, setDevice] = useState(DEVICES[0]);
  const [description, setDescription] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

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
      const { data: p } = await supabase.from('profiles').select('display_name').eq('id', data.user.id).maybeSingle();
      if (!alive) return;
      if (!p) {
        window.location.replace('/onboarding');
        return;
      }
      setReporterName(p.display_name);
    })();
    return () => {
      alive = false;
    };
  }, []);

  function validate() {
    const errors = {};
    if (!reporterName.trim()) errors.reporterName = '请填写报修人姓名';
    if (!area.trim()) errors.area = '请选择办公区';
    if (!device.trim()) errors.device = '请选择设备';
    if (!description.trim()) errors.description = '请填写故障描述';
    else if (description.trim().length < 5) errors.description = '故障描述太短，请至少写 5 个字';
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setSubmitError('还有必填项没有填好，请检查下面标红的位置。');
      return;
    }
    if (!hasSupabaseEnv) {
      // 演示模式下继续走本地存储，不阻断体验
    }

    setBusy(true);
    const supabase = getSupabase();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData || !userData.user) {
      setBusy(false);
      window.location.replace('/login');
      return;
    }

    const { data, error } = await supabase
      .from('reports')
      .insert({
        reporter_name: reporterName.trim(),
        area: area.trim(),
        device: device.trim(),
        description: description.trim(),
        status: '待处理',
        created_by: userData.user.id,
      })
      .select('id')
      .single();

    setBusy(false);
    if (error) {
      setSubmitError('提交失败：' + error.message);
      return;
    }
    window.location.replace(`/reports/${data.id}`);
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">新建报修</h1>
          <p className="mt-1 text-sm text-slate-500">填完保存，同组同学立刻能在列表里看到。</p>
        </div>
        <Link href="/" className="btn-ghost">
          返回列表
        </Link>
      </header>

      <form className="card flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">
            报修人姓名 <span className="text-red-500">*</span>
          </span>
          <input
            className={'input ' + (fieldErrors.reporterName ? 'border-red-400' : '')}
            placeholder="填写测试姓名，例如：测试同学A"
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
          />
          {fieldErrors.reporterName && <span className="text-xs text-red-600">{fieldErrors.reporterName}</span>}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">
            办公区 <span className="text-red-500">*</span>
          </span>
          <select className="input" value={area} onChange={(e) => setArea(e.target.value)}>
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          {fieldErrors.area && <span className="text-xs text-red-600">{fieldErrors.area}</span>}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">
            设备 <span className="text-red-500">*</span>
          </span>
          <select className="input" value={device} onChange={(e) => setDevice(e.target.value)}>
            {DEVICES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          {fieldErrors.device && <span className="text-xs text-red-600">{fieldErrors.device}</span>}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">
            故障描述 <span className="text-red-500">*</span>
          </span>
          <textarea
            className={'input min-h-[120px] ' + (fieldErrors.description ? 'border-red-400' : '')}
            placeholder="例如：发送打印任务后没有反应，面板一直显示就绪但没有出纸。"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {fieldErrors.description && <span className="text-xs text-red-600">{fieldErrors.description}</span>}
          <span className="text-xs text-slate-400">{description.trim().length} 字</span>
        </label>

        {submitError && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{submitError}</div>}

        <div className="flex justify-end gap-2">
          <Link href="/" className="btn-ghost">
            取消
          </Link>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? '提交中…' : '保存报修'}
          </button>
        </div>
      </form>
    </div>
  );
}
