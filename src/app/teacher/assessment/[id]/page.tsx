'use client';
import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supa, api } from '@/lib/supa';
import { overall } from '@/lib/mark';
import { TYPES, WRITING_CRITERIA, SPEAKING_CRITERIA, type SetType } from '@/lib/spec';
import { fmtTime } from '@/lib/stats';
import { Spinner, Err, PageTitle, Tag, Pill, Ring } from '@/components/ui';
import { SectionView, AiBlock } from '@/components/Result';
import { Playback, Photo } from '@/components/media';

type FB = Record<string, Record<string, { scores: Record<string, number | null>; comment: string }>>;
const pct = (scores: Record<string, number | null>) => { const v = Object.values(scores || {}).filter((x): x is number => x != null); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / (v.length * 5)) * 100) : null; };
export default function Review({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const [a, setA] = useState<any>(null); const [detail, setDetail] = useState<any>(null); const [student, setStudent] = useState<any>(null); const [orig, setOrig] = useState<any>(null);
  const [fb, setFb] = useState<FB>({}); const [comment, setComment] = useState(''); const [manual, setManual] = useState<string>(''); const [includeAi, setIncludeAi] = useState(true); const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    const { data: at, error } = await supa().from('attempts').select('*').eq('id', id).single(); if (error || !at) return setErr('Submission not found.');
    const [{ data: d }, { data: st }] = await Promise.all([supa().from('attempt_details').select('detail').eq('attempt_id', id).maybeSingle(), supa().from('profiles').select('*').eq('id', at.student_id).single()]);
    if (at.revision_of) { const { data: o } = await supa().from('attempt_details').select('detail').eq('attempt_id', at.revision_of).maybeSingle(); setOrig(o?.detail || null); }
    setA(at); setDetail(d?.detail || { sections: at.result?.sections || [] }); setStudent(st); setComment(at.teacher_feedback?.comment || ''); setFb(at.teacher_feedback?.sections || {}); setManual('');
  }, [id]);
  useEffect(() => { load(); }, [load]);
  if (err && !a) return <Err msg={err} />; if (!a || !detail) return <Spinner />;
  const secs: any[] = detail.sections; const ai = detail.ai || {};
  const setScore = (i: number, key: string, c: string, v: number | null) => setFb(p => ({ ...p, [i]: { ...(p[i] || {}), [key]: { scores: { ...(p[i]?.[key]?.scores || {}), [c]: v }, comment: p[i]?.[key]?.comment || '' } } }));
  const setCmt = (i: number, key: string, v: string) => setFb(p => ({ ...p, [i]: { ...(p[i] || {}), [key]: { scores: p[i]?.[key]?.scores || {}, comment: v } } }));
  const useAi = () => { const next: FB = { ...fb }; secs.forEach((s, i) => s.productive.forEach((p: any) => { const x = ai[i]?.[p.key]; if (x) next[i] = { ...(next[i] || {}), [p.key]: { scores: { ...x.scores, ...(next[i]?.[p.key]?.scores && Object.fromEntries(Object.entries(next[i][p.key].scores).filter(([, v]) => v != null))) }, comment: next[i]?.[p.key]?.comment || x.summary || '' } }; })); setFb(next); };
  const rubric: Record<string, number | undefined> = {}; secs.forEach((s, i) => { if (!s.productive.length) return; const ps = s.productive.map((p: any) => pct(fb[i]?.[p.key]?.scores || {})); if (ps.every((x: any) => x != null)) rubric[i] = Math.round(ps.reduce((x: number, y: number) => x + y, 0) / ps.length); });
  const o = overall(secs, rubric); const finalScore = manual !== '' ? Math.max(0, Math.min(100, Number(manual))) : o.percent; const hasProd = secs.some(s => s.productive.length);
  const save = async (status: 'reviewed' | 'returned' | 'draft') => {
    setErr(''); setMsg(''); if (status === 'returned' && !comment.trim()) return setErr('Write a comment explaining what the student should revise.'); if (status === 'reviewed' && hasProd && o.pending && manual === '') return setErr('Score every criterion for each writing and speaking response (or enter a manual final score) before releasing.');
    setBusy(status); const tf = { comment, sections: fb, rubric, reviewed_at: new Date().toISOString() };
    const patch: any = status === 'draft' ? { teacher_feedback: tf } : { teacher_feedback: tf, ai_feedback: includeAi ? ai : null, feedback_released: true, status, ...(status === 'reviewed' ? { score: finalScore } : {}) };
    const { error } = await supa().from('attempts').update(patch).eq('id', id); setBusy(''); if (error) return setErr(error.message);
    if (status !== 'draft') await supa().from('notifications').insert({ student_id: a.student_id, message: status === 'returned' ? `Your teacher returned “${secs[0]?.title}” for revision.` : `New feedback is available for “${a.mock_id ? 'your mock examination' : secs[0]?.title}”.` });
    setMsg(status === 'draft' ? 'Draft saved. The student cannot see it yet.' : status === 'returned' ? 'Returned to the student for revision.' : 'Feedback approved and released to the student.'); load();
  };
  const runAi = async () => { setBusy('ai'); setErr(''); try { const r = await api('/api/teacher', { action: 'assess', attemptId: id }); if (r.skipped) setErr(r.skipped); else if (r.error) setErr(`AI assessment finished with a problem: ${r.error}`); await load(); } catch (e: any) { setErr(e.message); } setBusy(''); };
  const releaseKey = async () => { await supa().from('attempts').update({ result: { released: true, sections: secs } }).eq('id', id); load(); };
  return <div><PageTitle title={`${student?.full_name || 'Student'} — ${a.mock_id ? `Mock Examination ${a.mock_id.split('-')[1]}` : secs[0]?.title}`} sub={`Submitted ${new Date(a.submitted_at).toLocaleString()} · ${a.mode} mode · ${fmtTime(a.time_spent)}${a.revision_of ? ' · revised submission' : ''}`} right={<div className="flex gap-2"><Link className="btn btn-ghost" href="/teacher/assessment">Back to list</Link>{student && <Link className="btn btn-ghost" href={`/teacher/students/${student.id}`}>Student profile</Link>}</div>} />
    <div className="card p-5 mb-4 flex flex-wrap items-center gap-5"><Ring value={finalScore} size={92} label="final" /><div className="flex-1 min-w-60 text-sm"><div>Status: {a.status === 'pending_review' ? <Tag tone="amber">Pending review</Tag> : a.status === 'reviewed' ? <Tag tone="green">Reviewed · released</Tag> : a.status === 'returned' ? <Tag tone="amber">Returned for revision</Tag> : <Tag>Auto-marked</Tag>} {a.result?.released === false && <Tag tone="slate">Answer key withheld</Tag>}</div><div className="muted mt-1">Automatic score (objective questions): {a.auto_score == null ? '—' : `${a.auto_score}%`} · Calculated final: {o.percent == null ? '—' : `${o.percent}%`}{o.pending ? ' (rubric incomplete)' : ''}</div>
      <div className="flex flex-wrap items-center gap-2 mt-2"><label className="label !mb-0">Adjust final score (%)</label><input className="input !w-24" type="number" min={0} max={100} placeholder="auto" value={manual} onChange={e => setManual(e.target.value)} />{a.result?.released === false && <button className="btn btn-ghost !py-1" onClick={releaseKey}>Release answer key to student</button>}</div></div>
      {hasProd && <div className="flex flex-col gap-2"><button className="btn btn-ghost" disabled={!!busy} onClick={runAi}>{busy === 'ai' ? 'Assessing…' : detail.ai ? 'Re-run AI assessment' : 'Run AI assessment'}</button>{detail.ai && <button className="btn btn-ghost" onClick={useAi}>Copy AI scores into rubric</button>}</div>}</div>
    {detail.ai_error && <div className="mb-3"><Err msg={`The last AI assessment reported: ${detail.ai_error}`} /></div>}
    {hasProd && !detail.ai && <div className="card p-4 mb-4 text-sm muted">No AI-assisted assessment is stored for this submission yet. It usually appears within a minute of submission; you can also run it manually, or score the responses yourself below.</div>}
    <div className="space-y-4">{secs.map((s, i) => <div key={i}>
      <SectionView s={{ ...s, productive: [] }} released rubric={rubric[i] ?? null} />
      {s.productive.map((p: any) => { const crit = p.kind === 'write' ? WRITING_CRITERIA : SPEAKING_CRITERIA; const x = ai[i]?.[p.key]; const before = orig?.sections?.[i]?.productive?.find((q: any) => q.key === p.key);
        return <div key={p.key} className="card p-5 mt-3"><div className="flex justify-between gap-3"><div className="font-semibold text-sm">{TYPES[s.type as SetType].label}: {p.prompt}</div><Pill value={pct(fb[i]?.[p.key]?.scores || {})} /></div>
          <div className="grid lg:grid-cols-2 gap-5 mt-3"><div>{p.photo && <div className="mb-3"><Photo id={p.photo} /></div>}<div className="label">Student’s response</div>{p.kind === 'speak' ? <Playback path={p.path} /> : <p className="text-sm whitespace-pre-line rounded-lg bg-[var(--bg)] p-3">{p.text || '(no answer)'}</p>}
            {x?.transcript && <><div className="label mt-3">Generated transcript</div><p className="text-sm rounded-lg bg-[var(--bg)] p-3">{x.transcript}</p></>}
            {before && <details className="mt-3"><summary className="text-sm font-semibold cursor-pointer">Compare with original submission</summary><div className="mt-2">{p.kind === 'speak' ? <Playback path={before.path} /> : <p className="text-sm whitespace-pre-line rounded-lg bg-amber-500/10 p-3">{before.text || '(no answer)'}</p>}</div></details>}
            {p.model && <details className="mt-3"><summary className="text-sm font-semibold cursor-pointer">Sample C1 response</summary><p className="text-sm mt-2 rounded-lg bg-emerald-500/10 p-3">{p.model}</p></details>}
            {x && !x.empty && <details className="mt-3" open><summary className="text-sm font-semibold cursor-pointer">AI-assisted assessment {x.percent != null && `(${x.percent}%)`}</summary><AiBlock a={x} /></details>}{x?.empty && <p className="text-sm muted mt-2">{x.summary}</p>}</div>
            <div><div className="label">Your rubric (0–5 per criterion)</div><div className="space-y-2">{crit.map(c => <div key={c} className="flex items-center justify-between gap-3 text-sm"><span>{c}{x?.scores?.[c] != null && <span className="muted text-xs"> · AI {x.scores[c]}</span>}</span><div className="flex gap-1">{[0, 1, 2, 3, 4, 5].map(v => <button key={v} onClick={() => setScore(i, p.key, c, fb[i]?.[p.key]?.scores?.[c] === v ? null : v)} className={`w-8 h-8 rounded-lg text-sm font-semibold border ${fb[i]?.[p.key]?.scores?.[c] === v ? 'bg-teal-brand text-white border-teal-brand' : 'border-[var(--line)]'}`} aria-label={`${c}: ${v}`}>{v}</button>)}</div></div>)}</div>
              <label className="label mt-3">Comment and recommendations for this response</label><textarea className="input min-h-24" value={fb[i]?.[p.key]?.comment || ''} onChange={e => setCmt(i, p.key, e.target.value)} /></div></div></div>; })}</div>)}</div>
    <div className="card p-5 mt-4"><label className="label">Overall comment to the student</label><textarea className="input min-h-24" value={comment} onChange={e => setComment(e.target.value)} placeholder="Strengths, priorities and next steps…" />
      {hasProd && <label className="text-sm flex items-center gap-2 mt-3"><input type="checkbox" checked={includeAi} onChange={e => setIncludeAi(e.target.checked)} /> Include the AI corrections and revised versions in the feedback the student sees</label>}
      <div className="mt-3"><Err msg={err} />{msg && <p className="text-sm text-emerald-brand">{msg}</p>}</div>
      <div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-ghost" disabled={!!busy} onClick={() => save('draft')}>Save draft</button><button className="btn btn-ghost" disabled={!!busy} onClick={() => save('returned')}>Return for revision</button><button className="btn btn-green" disabled={!!busy} onClick={() => save('reviewed')}>Approve and release feedback</button></div>
      <p className="text-xs muted mt-2">Nothing on this page is visible to the student until you approve and release it. Parent reports use only released scores.</p></div>
  </div>;
}
