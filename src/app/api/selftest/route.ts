// End-to-end self-test. Disabled unless SELFTEST_TOKEN is set; remove that variable in Vercel to switch this route off.
// It creates temporary accounts (username prefix "selftest-"), exercises the real API and database rules, then deletes them.
import { createClient } from '@supabase/supabase-js';
import { admin } from '@/lib/server';
export const maxDuration = 300;
const DOMAIN = 'students.epa.local';
export async function GET(req: Request) {
  const url = new URL(req.url); const secret = process.env.SELFTEST_TOKEN;
  if (!secret || url.searchParams.get('token') !== secret) return new Response('Not found', { status: 404 });
  const db = admin(); const origin = url.origin; const checks: { name: string; ok: boolean; info?: any }[] = []; const ck = (name: string, ok: boolean, info?: any) => checks.push({ name, ok, info });
  const purge = async () => { const { data } = await db.from('profiles').select('id').like('username', 'selftest-%'); for (const p of data || []) await db.auth.admin.deleteUser(p.id); await db.from('classes').delete().like('name', 'selftest-%'); return (data || []).length; };
  if (url.searchParams.get('cleanup')) return Response.json({ removed: await purge() });
  if (url.searchParams.get('status')) { const { data: ps } = await db.from('profiles').select('id').like('username', 'selftest-%'); const { data: at } = await db.from('attempts').select('id,status,score,set_id').in('student_id', (ps || []).map(p => p.id)); const { data: det } = await db.from('attempt_details').select('attempt_id,detail').in('attempt_id', (at || []).map(a => a.id)); const { data: au } = await db.from('audio_scripts').select('id,path').in('id', ['lt-1-1', 'il-1-t1', 'is-1-1']); return Response.json({ attempts: at, ai: (det || []).map(d => ({ attempt: d.attempt_id, ai_at: d.detail.ai_at || null, ai_error: d.detail.ai_error || null, rubric: d.detail.ai_rubric || null, sample: Object.values(d.detail.ai || {}).flatMap((x: any) => Object.values(x)).map((f: any) => ({ percent: f.percent, summary: f.summary, errors: f.errors?.length }))[0] || null })), audio: au }); }
  try {
    await purge(); const ts = Date.now(); const pw = () => `St-${crypto.randomUUID()}`;
    const anon = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const { data: cls } = await db.from('classes').insert({ name: `selftest-${ts}` }).select().single();
    const mk = async (role: 'student' | 'teacher', n: string) => { const email = `selftest-${n}-${ts}@${DOMAIN}`, password = pw(); const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true }); if (error) throw error; await db.from('profiles').insert({ id: data.user.id, role, username: `selftest-${n}-${ts}`, full_name: `Selftest ${n}`, class_id: role === 'student' ? cls!.id : null }); const c = anon(); const s = await c.auth.signInWithPassword({ email, password }); if (s.error) throw s.error; return { id: data.user.id, c, session: s.data.session! }; };
    const A = await mk('student', 'alpha'), B = await mk('student', 'beta'), T = await mk('teacher', 'teacher');
    ck('student can sign in', !!A.session.access_token);
    const cnt = async (c: any, t: string) => { const { data, error } = await c.from(t).select('*', { count: 'exact' }).limit(500); return error ? `error:${error.message}` : data.length; };
    ck('student sees only own profile', (await cnt(A.c, 'profiles')) === 1, await cnt(A.c, 'profiles'));
    for (const t of ['set_keys', 'photo_notes', 'audio_scripts', 'attempt_details', 'app_settings']) ck(`student cannot read ${t}`, (await cnt(A.c, t)) === 0, await cnt(A.c, t));
    ck('student sees published sets', ((await cnt(A.c, 'question_sets')) as number) >= 110, await cnt(A.c, 'question_sets'));
    ck('student sees mock exams', ((await cnt(A.c, 'mock_exams')) as number) >= 10);
    const w = await A.c.from('attempts').insert({ student_id: A.id, set_id: 'read_select-1', score: 100, status: 'submitted' }); ck('student cannot write attempts directly', !!w.error);
    const up = await A.c.from('profiles').update({ role: 'teacher' }).eq('id', A.id).select(); ck('student cannot change own role', !up.data?.length);
    const call = async (who: typeof A, body: any) => { const r = await fetch(`${origin}/api/attempt`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${who.session.access_token}` }, body: JSON.stringify(body) }); return { status: r.status, json: await r.json().catch(() => ({})) }; };
    // Objective set: answer half correctly
    const { data: set } = await db.from('question_sets').select('content').eq('id', 'read_select-1').single(); const { data: key } = await db.from('set_keys').select('key').eq('set_id', 'read_select-1').single();
    const st = await call(A, { action: 'start', setId: 'read_select-1', mode: 'timed' }); ck('start attempt', st.status === 200 && !!st.json.attempt?.id, st.json.error);
    const ans: any = {}; set!.content.words.forEach((wd: string, i: number) => (ans[`w${i}`] = i < 9 ? key!.key.real[wd] : !key!.key.real[wd]));
    const sv = await call(A, { action: 'save', id: st.json.attempt.id, answers: { 0: ans }, time_spent: 40 }); ck('autosave', sv.status === 200);
    const again = await call(A, { action: 'start', setId: 'read_select-1', mode: 'timed' }); ck('resume returns same attempt with saved answers', again.json.attempt?.id === st.json.attempt.id && Object.keys(again.json.attempt.answers?.[0] || {}).length === 18);
    const sb = await call(A, { action: 'submit', id: st.json.attempt.id, answers: { 0: ans }, time_spent: 90 }); ck('submit', sb.status === 200, sb.json.error);
    const { data: mine } = await A.c.from('attempts').select('*').eq('id', st.json.attempt.id).single(); ck('automatic marking: 9/18 = 50%', mine?.score === 50 && mine?.status === 'submitted', { score: mine?.score, status: mine?.status });
    ck('result includes correct answers and explanations', !!mine?.result?.sections?.[0]?.items?.[0]?.note && mine.result.sections[0].items.length === 18);
    ck('double submit rejected', (await call(A, { action: 'submit', id: st.json.attempt.id, answers: {} })).status === 409);
    ck('another student cannot read the attempt', !(await B.c.from('attempts').select('id').eq('id', st.json.attempt.id)).data?.length);
    ck('another student cannot submit to it', (await call(B, { action: 'save', id: st.json.attempt.id, answers: {} })).status === 404);
    // Writing set -> pending review + AI assessment in the background
    const w1 = await call(A, { action: 'start', setId: 'interactive_writing-1', mode: 'practice' }); const w2 = await call(A, { action: 'submit', id: w1.json.attempt.id, time_spent: 300, answers: { 0: { w0: 'One activity I enjoy is play badminton with my brother in the weekend. I start it two years ago when my father buy me a racket. It is important to me because it make me healthy and I can relax after study. Sometimes we join a small competition in my neighbourhood and I feel very exciting.', w1: 'A beginner can feel tired quickly and they do not know the rules. They should practise little by little and watch video for learn.' } } });
    const { data: wr } = await A.c.from('attempts').select('status,score,result').eq('id', w1.json.attempt.id).single(); ck('writing saved as pending teacher review', w2.status === 200 && wr?.status === 'pending_review', wr?.status); ck('model answers released after submission', !!wr?.result?.sections?.[0]?.productive?.[0]?.model);
    // Teacher side
    ck('teacher sees student results', ((await T.c.from('attempts').select('id').eq('student_id', A.id)).data || []).length === 2);
    ck('teacher reads answer keys and details', ((await cnt(T.c, 'set_keys')) as number) >= 110 && ((await cnt(T.c, 'attempt_details')) as number) >= 2);
    const rel = await T.c.from('attempts').update({ status: 'reviewed', score: 72, feedback_released: true, teacher_feedback: { comment: 'Selftest feedback', rubric: { 0: 72 }, sections: {} } }).eq('id', w1.json.attempt.id).select(); ck('teacher can score and release feedback', rel.data?.length === 1, rel.error?.message);
    const seen = await A.c.from('attempts').select('score,teacher_feedback,feedback_released').eq('id', w1.json.attempt.id).single(); ck('student sees released feedback', seen.data?.score === 72 && seen.data?.teacher_feedback?.comment === 'Selftest feedback');
    const asg = await T.c.from('assignments').insert({ title: 'Selftest assignment', class_id: cls!.id, set_ids: ['fill_blanks-1'], max_attempts: 1, release_keys: false }).select().single(); ck('teacher creates assignment', !!asg.data?.id, asg.error?.message);
    ck('student sees class assignment', ((await A.c.from('assignments').select('id')).data || []).length === 1);
    const a1 = await call(A, { action: 'start', setId: 'fill_blanks-1', assignmentId: asg.data!.id }); await call(A, { action: 'submit', id: a1.json.attempt.id, answers: { 0: { f0: 'ignment' } }, time_spent: 30 }); const { data: ar } = await A.c.from('attempts').select('result,score').eq('id', a1.json.attempt.id).single();
    ck('withheld answer key is not sent to the student', ar?.result?.released === false && ar.result.sections[0].items[1].expected === '—', ar?.score); ck('attempt limit enforced', (await call(A, { action: 'start', setId: 'fill_blanks-1', assignmentId: asg.data!.id })).status === 403);
    const tr = await fetch(`${origin}/api/teacher`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${A.session.access_token}` }, body: JSON.stringify({ action: 'createStudents', students: [{ full_name: 'x' }] }) }); ck('student blocked from teacher API', tr.status === 403);
    const up2 = await A.c.storage.from('recordings').upload(`${A.id}/selftest/x.webm`, new Blob([new Uint8Array(200)], { type: 'audio/webm' })); ck('student can store own recording', !up2.error, up2.error?.message);
    const up3 = await A.c.storage.from('recordings').upload(`${B.id}/selftest/x.webm`, new Blob([new Uint8Array(200)], { type: 'audio/webm' })); ck('student cannot write into another student’s folder', !!up3.error);
    ck('other student cannot read the recording', !!(await B.c.storage.from('recordings').download(`${A.id}/selftest/x.webm`)).error); ck('teacher can read the recording', !(await T.c.storage.from('recordings').download(`${A.id}/selftest/x.webm`)).error);
    const au = await fetch(`${origin}/api/audio?id=lt-1-1`, { redirect: 'manual' }); ck('listening audio is generated and stored', au.status === 302, au.status === 302 ? au.headers.get('location') : await au.text());
    const ph = await fetch(db.storage.from('media').getPublicUrl('photos/park-picnic.jpg').data.publicUrl); ck('photographs are stored and served', ph.ok && (ph.headers.get('content-type') || '').includes('image'));
    const out: any = { passed: checks.filter(c => c.ok).length, failed: checks.filter(c => !c.ok).length, checks };
    if (url.searchParams.get('session')) { const f = (s: any) => `#access_token=${s.access_token}&refresh_token=${s.refresh_token}&expires_in=${s.expires_in}&token_type=bearer&type=magiclink`; out.student_login = `${origin}/login${f(A.session)}`; out.teacher_login = `${origin}/login${f(T.session)}`; out.note = 'Temporary accounts kept for interface testing. Call ?cleanup=1 afterwards.'; } else { await db.storage.from('recordings').remove([`${A.id}/selftest/x.webm`]); out.removed = await purge(); }
    return Response.json(out);
  } catch (e: any) { return Response.json({ error: String(e?.message || e), checks }, { status: 500 }); }
}
