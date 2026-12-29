import { TYPES, TYPE_ORDER, SKILLS, type SetType, type Skill } from './spec';
export type Attempt = { id: string; student_id: string; set_id: string | null; mock_id: string | null; assignment_id: string | null; set_type: string; mode: string; status: string; score: number | null; auto_score: number | null; time_spent: number; started_at: string; submitted_at: string | null; result: any; teacher_feedback: any; ai_feedback: any; feedback_released: boolean; answers?: any; revision_of?: string | null };
export const done = (a: Attempt) => a.status !== 'in_progress';
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
const day = (d: string | Date) => new Date(d).toLocaleDateString('en-CA');

export function summarise(attempts: Attempt[], totalSets = 110) {
  const fin = attempts.filter(done).sort((a, b) => +new Date(a.submitted_at!) - +new Date(b.submitted_at!));
  const scored = fin.filter(a => a.score != null);
  const byType = Object.fromEntries(TYPE_ORDER.map(t => {
    const list = scored.filter(a => a.set_type === t); const sc = list.map(a => a.score as number);
    return [t, { count: fin.filter(a => a.set_type === t).length, first: sc[0] ?? null, previous: sc.length > 1 ? sc[sc.length - 2] : null, latest: sc[sc.length - 1] ?? null, best: sc.length ? Math.max(...sc) : null, average: avg(sc), sets: new Set(fin.filter(a => a.set_type === t).map(a => a.set_id)).size }];
  })) as Record<SetType, { count: number; first: number | null; previous: number | null; latest: number | null; best: number | null; average: number | null; sets: number }>;
  // Mock sections also feed the per-type picture
  const typeScores: Record<string, number[]> = {}; scored.forEach(a => { if (a.set_type !== 'mock') (typeScores[a.set_type] ||= []).push(a.score as number); else (a.result?.sections || []).forEach((s: any) => { if (s.percent != null) (typeScores[s.type] ||= []).push(s.percent); }); });
  const skills = Object.fromEntries(SKILLS.map(sk => { const xs: number[] = []; TYPE_ORDER.forEach(t => { if (TYPES[t].skills.includes(sk) && typeScores[t]?.length) xs.push(avg(typeScores[t].slice(-3))!); }); return [sk, avg(xs)]; })) as Record<Skill, number | null>;
  const setsDone = new Set(fin.filter(a => a.set_id).map(a => a.set_id)).size;
  const items = fin.flatMap(a => (a.result?.sections || []).flatMap((s: any) => s.items || [])); const right = items.filter((i: any) => i.ok).length;
  const days = [...new Set(fin.map(a => day(a.submitted_at!)))].sort(); let streak = 0; { const d = new Date(); if (!days.includes(day(d))) d.setDate(d.getDate() - 1); while (days.includes(day(d))) { streak++; d.setDate(d.getDate() - 1); } }
  let best = 0, run = 0, prev: Date | null = null; days.forEach(s => { const d = new Date(s); run = prev && (+d - +prev) / 864e5 === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
  const xp = fin.reduce((s, a) => s + 20 + Math.round((a.score ?? 50) / 5) + (a.mode === 'mock' ? 60 : 0) + (a.mode === 'timed' ? 5 : 0), 0);
  const ranked = TYPE_ORDER.filter(t => byType[t].average != null).sort((a, b) => byType[a].average! - byType[b].average!);
  const today = fin.filter(a => day(a.submitted_at!) === day(new Date())).length;
  return { fin, scored, byType, skills, setsDone, remaining: Math.max(0, totalSets - setsDone), completion: Math.round((setsDone / totalSets) * 100), average: avg(scored.map(a => a.score as number)), accuracy: items.length ? Math.round((right / items.length) * 100) : null, seconds: fin.reduce((s, a) => s + (a.time_spent || 0), 0), streak, bestStreak: best, xp, level: Math.floor(xp / 250) + 1, weakest: ranked.slice(0, 3), strongest: ranked.slice(-3).reverse(), today, days, pending: fin.filter(a => a.status === 'pending_review').length, mocks: fin.filter(a => a.mode === 'mock').length };
}
export function timeline(attempts: Attempt[], by: 'day' | 'week' | 'month') {
  const key = (d: Date) => by === 'day' ? day(d) : by === 'month' ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : (() => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return day(x); })();
  const m = new Map<string, { n: number; sum: number; cnt: number; secs: number }>();
  attempts.filter(done).forEach(a => { const k = key(new Date(a.submitted_at!)); const e = m.get(k) || { n: 0, sum: 0, cnt: 0, secs: 0 }; e.n++; e.secs += a.time_spent || 0; if (a.score != null) { e.sum += a.score; e.cnt++; } m.set(k, e); });
  return [...m.entries()].sort().map(([k, e]) => ({ period: k, attempts: e.n, average: e.cnt ? Math.round(e.sum / e.cnt) : null, minutes: Math.round(e.secs / 60) }));
}
export function mistakes(attempts: Attempt[]) {
  const out: { attempt: string; set_id: string; type: SetType; title: string; label: string; given: string; expected: string; note?: string; when: string }[] = [];
  attempts.filter(done).forEach(a => (a.result?.sections || []).forEach((s: any) => { if (a.result.released === false) return; (s.items || []).forEach((i: any) => { if (i.ok === false) out.push({ attempt: a.id, set_id: s.set_id, type: s.type, title: s.title, label: i.label, given: i.given, expected: i.expected, note: i.note, when: a.submitted_at! }); }); }));
  return out.reverse();
}
export const BADGES: { id: string; name: string; desc: string; test: (s: ReturnType<typeof summarise>) => boolean }[] = [
  { id: 'first', name: 'First Step', desc: 'Complete your first practice set', test: s => s.fin.length >= 1 },
  { id: 'ten', name: 'Committed', desc: 'Complete 10 practice sets', test: s => s.setsDone >= 10 },
  { id: 'quarter', name: 'Quarter Way', desc: 'Complete 25% of the library', test: s => s.completion >= 25 },
  { id: 'half', name: 'Halfway There', desc: 'Complete 50% of the library', test: s => s.completion >= 50 },
  { id: 'all', name: 'Library Master', desc: 'Complete every practice set', test: s => s.completion >= 100 },
  { id: 'streak3', name: '3-Day Streak', desc: 'Practise three days in a row', test: s => s.bestStreak >= 3 },
  { id: 'streak7', name: 'Weekly Rhythm', desc: 'Practise seven days in a row', test: s => s.bestStreak >= 7 },
  { id: 'streak30', name: 'Unstoppable', desc: 'Practise thirty days in a row', test: s => s.bestStreak >= 30 },
  { id: 'ace', name: 'Ninety Plus', desc: 'Score 90% or more on any set', test: s => s.scored.some(a => (a.score as number) >= 90) },
  { id: 'allround', name: 'All-Rounder', desc: 'Attempt all 11 question types', test: s => TYPE_ORDER.every(t => s.byType[t].count > 0) },
  { id: 'mock', name: 'Exam Ready', desc: 'Complete a full mock examination', test: s => s.mocks >= 1 },
  { id: 'mock5', name: 'Seasoned Candidate', desc: 'Complete five mock examinations', test: s => s.mocks >= 5 },
  { id: 'climb', name: 'On the Rise', desc: 'Improve a question type by 15 percentage points', test: s => TYPE_ORDER.some(t => s.byType[t].first != null && s.byType[t].best! - s.byType[t].first! >= 15) },
  { id: 'c1', name: 'C1 Challenger', desc: 'Score 80% or more on a C1 or C1+ set', test: s => s.scored.some(a => (a.score as number) >= 80 && /-(7|8|9|10)$/.test(a.set_id || '')) },
];
export const fmtTime = (secs: number) => { const h = Math.floor(secs / 3600), m = Math.round((secs % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };
export const pp = (a: number | null, b: number | null) => (a == null || b == null ? '—' : `${b - a >= 0 ? '+' : ''}${b - a} pp`);
