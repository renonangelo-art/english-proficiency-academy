import { after } from 'next/server';
import { who, json } from '@/lib/server';
import { markSection, redact, overall, type Section } from '@/lib/mark';
import { assess } from '@/lib/assess';
export const maxDuration = 300;

export async function POST(req: Request) {
  const me = await who(req); if (!me) return json({ error: 'Please sign in again.' }, 401);
  const { db, profile } = me; const b = await req.json();
  try {
    if (b.action === 'start') {
      if (profile.role !== 'student') return json({ error: 'Only students can start an attempt.' }, 403);
      let assignment: any = null;
      if (b.assignmentId) {
        const { data } = await db.from('assignments').select('*').eq('id', b.assignmentId).single(); assignment = data;
        if (!assignment || !(assignment.student_id === profile.id || (!assignment.student_id && assignment.class_id === profile.class_id))) return json({ error: 'This assignment is not available to you.' }, 403);
        if (new Date(assignment.available_from) > new Date()) return json({ error: 'This assignment is not open yet.' }, 403);
      }
      const col = b.mockId ? 'mock_id' : 'set_id'; const target = b.mockId || b.setId;
      const { data: item } = await db.from(b.mockId ? 'mock_exams' : 'question_sets').select('*').eq('id', target).single();
      if (!item || !item.published) return json({ error: 'This activity is not available.' }, 404);
      if (!b.mockId && item.locked && !assignment) return json({ error: 'This practice set is locked by your teacher.' }, 403);
      const mode = b.mockId ? 'mock' : assignment ? (assignment.timed ? 'timed' : 'practice') : b.mode === 'timed' ? 'timed' : b.mode === 'targeted' ? 'targeted' : 'practice';
      let q = db.from('attempts').select('*').eq('student_id', profile.id).eq(col, target).eq('status', 'in_progress').eq('mode', mode);
      q = assignment ? q.eq('assignment_id', assignment.id) : q.is('assignment_id', null);
      const { data: open } = await q.limit(1);
      if (open?.length) return json({ attempt: open[0] });
      if (assignment) { const { count } = await db.from('attempts').select('id', { count: 'exact', head: true }).eq('student_id', profile.id).eq('assignment_id', assignment.id).eq(col, target).neq('status', 'in_progress'); if ((count || 0) >= assignment.max_attempts) return json({ error: `You have used all ${assignment.max_attempts} attempt(s) for this assignment.` }, 403); }
      const { data: created, error } = await db.from('attempts').insert({ student_id: profile.id, [col]: target, assignment_id: assignment?.id || null, set_type: b.mockId ? 'mock' : item.type, mode, revision_of: b.revisionOf || null }).select().single();
      if (error) throw error; return json({ attempt: created });
    }
    const { data: at } = await db.from('attempts').select('*').eq('id', b.id).single();
    if (!at || at.student_id !== profile.id) return json({ error: 'Attempt not found.' }, 404);
    if (at.status !== 'in_progress') return json({ error: 'This attempt has already been submitted.', done: true }, 409);
    if (b.action === 'save') { await db.from('attempts').update({ answers: b.answers || {}, time_spent: Math.max(at.time_spent || 0, b.time_spent | 0) }).eq('id', at.id); return json({ ok: true }); }
    if (b.action === 'submit') {
      const ids: string[] = at.mock_id ? (await db.from('mock_exams').select('sections').eq('id', at.mock_id).single()).data!.sections : [at.set_id];
      const { data: sets } = await db.from('question_sets').select('id,type,title,content').in('id', ids);
      const { data: keys } = await db.from('set_keys').select('*').in('set_id', ids);
      const answers = b.answers || at.answers || {};
      const sections: Section[] = ids.map((id, i) => markSection(sets!.find(s => s.id === id) as any, keys!.find(k => k.set_id === id)!.key, answers[i] || {}));
      let release = true; if (at.assignment_id) { const { data: a } = await db.from('assignments').select('release_keys').eq('id', at.assignment_id).single(); release = a?.release_keys !== false; }
      const o = overall(sections, {}); const pending = sections.some(s => s.pending);
      await db.from('attempt_details').upsert({ attempt_id: at.id, detail: { sections } });
      const { error } = await db.from('attempts').update({ answers, time_spent: Math.max(at.time_spent || 0, b.time_spent | 0), status: pending ? 'pending_review' : 'submitted', submitted_at: new Date().toISOString(), result: { released: release, sections: release ? sections : sections.map(redact) }, score: o.percent, auto_score: o.percent }).eq('id', at.id);
      if (error) throw error;
      await db.from('profiles').update({ last_active: new Date().toISOString() }).eq('id', profile.id);
      if (pending) after(() => assess(at.id).catch(e => console.error('assess failed', e)));
      return json({ ok: true, id: at.id });
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (e: any) { console.error(e); return json({ error: e.message || 'Something went wrong.' }, 500); }
}
