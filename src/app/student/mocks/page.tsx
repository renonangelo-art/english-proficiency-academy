'use client';
import Link from 'next/link';
import { useMe } from '@/components/Shell';
import { useStudent, useStart } from '@/lib/useStudent';
import { done } from '@/lib/stats';
import { TYPES, type SetType } from '@/lib/spec';
import { Spinner, Err, PageTitle, Pill, Tag, Disclaimer } from '@/components/ui';
export default function Mocks() {
  const { profile } = useMe(); const { data, error } = useStudent(profile.id); const { start, busy, error: e2 } = useStart();
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  return <div><PageTitle title="Mock Examinations" sub="Mixed-question simulations under timed conditions. Allow about 55–60 minutes, a quiet room and a working microphone." />
    <div className="card p-4 mb-4 text-sm">Each mock examination contains all 11 question types in sequence, uses the timed-mode limits, and <strong>hides answers and explanations until the whole examination is complete</strong>. You can leave and continue later, but each timer restarts for the question you return to.</div><Err msg={e2} />
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{data.mocks.map((m: any) => { const list = data.attempts.filter(a => a.mock_id === m.id); const fin = list.filter(done); const open = list.find(a => !done(a)); const sc = fin.filter(a => a.score != null).map(a => a.score as number);
      return <div key={m.id} className="card p-5"><div className="flex justify-between items-start"><div><div className="font-bold">{m.title}</div><div className="text-xs muted">{m.level} · {m.sections.length} sections · about 55 min</div></div>{fin.length ? <Tag tone="green">Completed ×{fin.length}</Tag> : open ? <Tag tone="amber">In progress</Tag> : <Tag>Not started</Tag>}</div>
        <div className="text-xs muted mt-3 leading-relaxed">{m.sections.map((id: string) => TYPES[id.replace(/-\d+$/, '') as SetType].label).join(' → ')}</div>
        <div className="flex items-center justify-between mt-4"><div className="text-xs">{sc.length ? <>Latest <Pill value={sc[sc.length - 1]} /></> : <span className="muted">No score yet</span>}</div><div className="flex gap-2">{fin.length > 0 && <Link className="btn btn-ghost" href={`/student/attempt/${fin[fin.length - 1].id}`}>Review</Link>}{open ? <Link className="btn btn-green" href={`/student/run/${open.id}`}>Continue</Link> : <button className="btn btn-green" disabled={!!busy} onClick={() => start({ mockId: m.id })}>{fin.length ? 'Retake' : 'Start'}</button>}</div></div></div>; })}</div>
    <Disclaimer className="mt-6" /></div>;
}
