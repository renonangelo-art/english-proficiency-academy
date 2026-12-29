import { createClient } from '@supabase/supabase-js';
export function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL; const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase is not configured on the server.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function who(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!token) return null;
  const db = admin(); const { data } = await db.auth.getUser(token);
  if (!data.user) return null;
  const { data: profile } = await db.from('profiles').select('*').eq('id', data.user.id).single();
  if (!profile || profile.archived) return null;
  return { db, user: data.user, profile };
}
export const json = (body: any, status = 200) => Response.json(body, { status });
export async function setting<T>(db: ReturnType<typeof admin>, key: string, fallback: T): Promise<T> { const { data } = await db.from('app_settings').select('value').eq('key', key).maybeSingle(); return (data?.value as T) ?? fallback; }
