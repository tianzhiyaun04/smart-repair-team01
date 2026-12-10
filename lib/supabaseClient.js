import { createClient } from '@supabase/supabase-js';
import { createDemoClient } from './demoStore';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// 配了 Supabase 就用真实数据库，没配就用浏览器内置的演示模式（数据只在本机）
export const hasSupabaseEnv = Boolean(url && anonKey);
export const isDemoMode = !hasSupabaseEnv;

let client = null;

export function getSupabase() {
  if (client) return client;
  client = hasSupabaseEnv
    ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
    : createDemoClient();
  return client;
}
