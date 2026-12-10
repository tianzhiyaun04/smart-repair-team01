import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function fail(message, status, extra) {
  return Response.json({ error: message, ...(extra || {}) }, { status });
}

function pickThree(list) {
  const cleaned = (Array.isArray(list) ? list : [])
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .slice(0, 3);
  return cleaned.length === 3 ? cleaned : null;
}

export async function POST(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const apiKey = process.env.AI_API_KEY || '';
  const baseUrl = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  if (!url || !anonKey) {
    return fail('站点还没有配置 Supabase 连接信息，AI 建议暂时不可用。', 503);
  }
  if (!apiKey) {
    return fail('AI 建议功能还没有配置密钥，请联系管理员后再试。', 503);
  }

  const auth = request.headers.get('authorization') || '';
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  if (!token) return fail('登录状态已失效，请重新登录。', 401);

  // 用访问者自己的身份读数据，RLS 保证只能读到本组报修
  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: 'Bearer ' + token } },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData || !userData.user) {
    return fail('登录状态已失效，请重新登录。', 401);
  }

  const body = await request.json().catch(() => ({}));
  const reportId = body && body.reportId ? String(body.reportId) : '';
  if (!reportId) return fail('缺少报修编号。', 400);

  const { data: report, error: reportError } = await supabase
    .from('reports')
    .select('id,area,device,description')
    .eq('id', reportId)
    .maybeSingle();

  if (reportError) return fail('读取报修失败：' + reportError.message, 500);
  if (!report) return fail('这条报修不存在，或者你没有查看它的权限。', 404);

  const prompt = [
    '你是办公设备报修助手。根据下面的报修信息，给出 3 条中文排查建议。',
    '要求：每条一行，先简单后进一步，三条互不重复，适合普通人自己就能做。',
    '禁止指导带电拆机、拆电源、接触裸露电路等危险操作；涉及冒烟、焦味、漏电时，第一条必须提示立即断电并找专业维修。',
    '只输出 JSON，格式为 {"suggestions":["...","...","..."]}，不要输出其他文字。',
    '',
    '办公区：' + report.area,
    '设备：' + report.device,
    '故障描述：' + report.description,
  ].join('\n');

  let suggestions = null;
  try {
    const aiResponse = await fetch(baseUrl.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: '你只输出合法 JSON，不写解释。' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!aiResponse.ok) {
      return fail('暂时无法获取排查建议，请稍后重试。', 502);
    }

    const payload = await aiResponse.json();
    const text =
      payload && payload.choices && payload.choices[0] && payload.choices[0].message
        ? String(payload.choices[0].message.content || '')
        : '';
    const jsonText = text.replace(/^[\s\S]*?(\{)/, '$1').replace(/\}[\s\S]*$/, '}');
    const parsed = JSON.parse(jsonText);
    suggestions = pickThree(parsed.suggestions);
  } catch (e) {
    return fail('暂时无法获取排查建议，请稍后重试。', 502);
  }

  if (!suggestions) return fail('AI 返回的建议格式不对，请稍后重试。', 502);

  // 建议跟着报修保存；保存失败时仍然把建议返回给页面，但明确提示没保存成功
  const { error: saveError } = await supabase
    .from('reports')
    .update({ ai_suggestions: suggestions, ai_generated_at: new Date().toISOString() })
    .eq('id', reportId);

  if (saveError) {
    return fail('建议已生成但保存失败，刷新后会丢失，请重试。', 500, { suggestions });
  }

  return Response.json({ suggestions });
}
