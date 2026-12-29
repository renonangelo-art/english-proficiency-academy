'use client';
import Link from 'next/link';
import { useMe } from '@/components/Shell';
import { useStudent, useStart } from '@/lib/useStudent';
import { done } from '@/lib/stats';
import { Spinner, Err, PageTitle, Pill, Tag, Empty } from '@/components/ui';
export default function Assignments() {
  const { profile } = useMe(); const { data, error } = useStudent(profile.id); const { start, busy, error: e2 } = useStart();
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const now = new Date();
  return <div><PageTitle title="My Assignments" sub="Work set by your teacher, with deadlines and attempt limits." /><Err msg={e2} />
    {!data.assignments.length && <div className="card"><Empty>Your teacher has not assigned anything yet.</Empty></div>}
    <div className="space-y-4">{data.assignments.map((a: any) => { const targets: string[] = a.mock_id ? [a.mock_id] : a.set_ids; const notOpen = new Date(a.available_from) > now; const overdue = a.due_at && new Date(a.due_at) < now;
      const rows = targets.map(t => { const list = data.attempts.filter(x => x.assignment_id === a.id && (x.set_id === t || x.mock_id === t)); const fin = list.filter(done); return { t, title: a.mock_id ? data.mocks.find((m: any) => m.id === t)?.title : data.sets.find(s => s.id === t)?.title || t, open: list.find(x => !done(x)), fin, last: fin[fin.length - 1] }; });
      const complete = rows.every(r => r.fin.length > 0);
      return <div key={a.id} className="card p-5"><div className="flex flex-wrap justify-between gap-2"><div><div className="font-bold">{a.title}</div><div className="text-xs muted">{a.due_at ? `Due ${new Date(a.due_at).toLocaleString()}` : 'No deadline'} · {a.timed ? 'Timed' : 'Untimed'} · up to {a.max_attempts} attempt{a.max_attempts === 1 ? '' : 's'} · answer key {a.release_keys ? 'shown after submission' : 'released by teacher'}</div></div><div>{complete ? <Tag tone="green">Completed</Tag> : notOpen ? <Tag>Opens {new Date(a.available_from).toLocaleString()}</Tag> : overdue ? <Tag tone="red">Overdue</Tag> : <Tag tone="amber">To do</Tag>}</div></div>
        <div className="mt-3 divide-y divide-[var(--line)]">{rows.map(r => <div key={r.t} className="flex flex-wrap items-center justify-between gap-2 py-2"><div className="text-sm">{r.title}<span className="muted text-xs"> · {r.fin.length}/{a.max_attempts} attempts used</span></div><div className="flex items-center gap-2">{r.last && (r.last.score != null ? <Pill value={r.last.score} /> : <Tag tone="amber">Pending review</Tag>)}{r.last && <Link className="btn btn-ghost" href={`/student/attempt/${r.last.id}`}>Review</Link>}{r.open ? <Link className="btn btn-green" href={`/student/run/${r.open.id}`}>Continue</Link> : r.fin.length < a.max_attempts && <button className="btn btn-green" disabled={!!busy || notOpen} onClick={() => start(a.mock_id ? { mockId: r.t, assignmentId: a.id } : { setId: r.t, assignmentId: a.id })}>{r.fin.length ? 'Try again' : 'Start'}</button>}</div></div>)}</div></div>; })}</div></div>;
}
