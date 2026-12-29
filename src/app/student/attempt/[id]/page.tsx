'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { supa } from '@/lib/supa';
import { TYPES, type SetType } from '@/lib/spec';
import { fmtTime } from '@/lib/stats';
import { useStart } from '@/lib/useStudent';
import { Spinner, Err, Ring, Stat, Disclaimer, PageTitle, Tag } from '@/components/ui';
import { SectionView } from '@/components/Result';

export default function AttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const [a, setA] = useState<any>(null); const [err, setErr] = useState(''); const { start, busy, error } = useStart();
  useEffect(() => { supa().from('attempts').select('*').eq('id', id).single().then(({ data, error }) => (error || !data ? setErr('This result could not be found.') : setA(data))); }, [id]);
  if (err) return <Err msg={err} />; if (!a) return <Spinner />;
  if (a.status === 'in_progress') return <div className="card p-6"><p>This attempt is still in progress.</p><Link className="btn btn-primary mt-3" href={`/student/run/${a.id}`}>Continue</Link></div>;
  const secs: any[] = a.result?.sections || []; const released = a.result?.released !== false; const fbOut = a.feedback_released; const tf = a.teacher_feedback || {}; const items = secs.flatMap(s => s.items || []); const right = items.filter((i: any) => i.ok).length;
  const title = a.mock_id ? `Mock Examination ${a.mock_id.split('-')[1]}` : secs[0]?.title; const weak = [...secs].filter(s => s.percent != null).sort((x, y) => x.percent - y.percent)[0];
  return <div>
    <PageTitle title="Results" sub={`${title} · ${a.mode === 'mock' ? 'Mock Test Mode' : a.mode === 'timed' ? 'Timed Mode' : 'Practice Mode'} · ${new Date(a.submitted_at).toLocaleString()}`} right={<div className="flex gap-2 no-print">{a.status === 'returned' && a.set_id && <button className="btn btn-green" disabled={!!busy} onClick={() => start({ setId: a.set_id, mode: a.mode, assignmentId: a.assignment_id || undefined, revisionOf: a.id })}>Revise and resubmit</button>}<button className="btn btn-ghost" disabled={!!busy} onClick={() => start(a.mock_id ? { mockId: a.mock_id } : { setId: a.set_id, mode: a.mode === 'timed' ? 'timed' : 'practice' })}>Retake</button><Link className="btn btn-primary" href={a.mock_id ? '/student/mocks' : '/student/practice'}>Back</Link></div>} />
    <Err msg={error} />
    {a.status === 'returned' && <div className="card p-4 mb-4 border-amber-400"><Tag tone="amber">Returned for revision</Tag><p className="text-sm mt-2">{tf.comment || 'Your teacher has asked you to revise this activity.'}</p></div>}
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
      <div className="card p-4 flex items-center justify-center col-span-2 lg:col-span-1"><Ring value={a.score} size={104} label={a.status === 'pending_review' ? 'so far' : 'score'} /></div>
      <Stat label="Raw score" value={items.length ? `${Math.round(items.reduce((s: number, i: any) => s + (i.score ?? 0), 0) * 10) / 10} / ${items.length}` : '—'} sub="auto-marked questions" />
      <Stat label="Accuracy" value={items.length ? `${Math.round((right / items.length) * 100)}%` : '—'} sub={`${right} correct · ${items.length - right} incorrect`} />
      <Stat label="Time spent" value={fmtTime(a.time_spent)} />
      <Stat label="Status" value={a.status === 'pending_review' ? 'Pending review' : a.status === 'reviewed' ? 'Reviewed' : a.status === 'returned' ? 'Returned' : 'Complete'} sub={a.status === 'pending_review' ? 'Writing and speaking are being assessed' : undefined} />
    </div>
    {a.status === 'pending_review' && <div className="card p-4 mb-4 text-sm">Your writing and speaking responses have been saved and are <strong>pending assessment</strong>. Feedback appears here after your teacher has reviewed and released it. The percentage above currently reflects only the automatically marked questions.</div>}
    {fbOut && tf.comment && a.status !== 'returned' && <div className="card p-4 mb-4"><div className="font-semibold text-sm mb-1">Teacher’s comment</div><p className="text-sm whitespace-pre-line">{tf.comment}</p></div>}
    <div className="space-y-4">{secs.map((s, i) => <SectionView key={i} s={s} released={released} ai={fbOut ? a.ai_feedback?.[i] : undefined} teacher={fbOut ? tf.sections?.[i] : undefined} rubric={fbOut ? tf.rubric?.[i] ?? null : null} />)}</div>
    {weak && <div className="card p-4 mt-4"><div className="font-semibold text-sm">Suggested follow-up</div><p className="text-sm muted mt-1">{weak.percent < 80 ? `Your lowest area here was ${TYPES[weak.type as SetType].label} (${weak.percent}%). Review the corrections above, then try another ${TYPES[weak.type as SetType].label} set or visit the Mistake Review centre.` : 'Strong work. Move on to the next difficulty level, or try this type in Timed Mode.'}</p><div className="mt-3 flex gap-2 no-print"><Link className="btn btn-ghost" href="/student/mistakes">Mistake Review</Link><Link className="btn btn-ghost" href={`/student/practice?type=${weak.type}`}>More {TYPES[weak.type as SetType].label}</Link></div></div>}
    <p className="text-xs muted mt-4">Percentages are internal practice scores. They are not Duolingo English Test scores and are not converted into them.</p><Disclaimer className="mt-2" />
  </div>;
}
