'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useMe } from '@/components/Shell';
import { useStudent, useStart } from '@/lib/useStudent';
import { mistakes, summarise } from '@/lib/stats';
import { TYPES, TYPE_ORDER, type SetType } from '@/lib/spec';
import { Spinner, Err, PageTitle, Empty, Tag, Pill } from '@/components/ui';
export default function Mistakes() {
  const { profile } = useMe(); const { data, error } = useStudent(profile.id); const { start, busy, error: e2 } = useStart(); const [type, setType] = useState<SetType | 'all'>('all'); const [hide, setHide] = useState(true);
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const all = mistakes(data.attempts); const s = summarise(data.attempts, data.sets.length); const list = type === 'all' ? all : all.filter(m => m.type === type);
  const types = TYPE_ORDER.filter(t => all.some(m => m.type === t));
  const similar = (t: SetType) => { const tried = new Set(s.fin.filter(a => a.set_type === t).map(a => a.set_id)); return data.sets.find(x => x.type === t && !tried.has(x.id) && !x.locked) || data.sets.filter(x => x.type === t && !x.locked)[0]; };
  // Improvement = latest score for the type is 80%+ after the mistake was made
  const improved = (t: SetType) => (s.byType[t].latest ?? 0) >= 80;
  return <div><PageTitle title="Mistake Review Centre" sub="Revisit incorrect answers, then practise similar questions until your latest score for that type reaches 80%." right={<label className="text-sm flex items-center gap-2"><input type="checkbox" checked={hide} onChange={e => setHide(e.target.checked)} /> Hide answers (self-test)</label>} /><Err msg={e2} />
    {!all.length ? <div className="card"><Empty>No mistakes recorded. Complete some practice sets and any incorrect answers will be collected here.</Empty></div> : <>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">{types.map(t => { const n = all.filter(m => m.type === t).length; const sim = similar(t); return <div key={t} className="card p-4"><div className="flex justify-between items-start"><div className="font-semibold text-sm">{TYPES[t].label}</div>{improved(t) ? <Tag tone="green">Improved</Tag> : <Tag tone="amber">Keep practising</Tag>}</div><div className="text-xs muted mt-1">{n} mistake{n === 1 ? '' : 's'} · latest score <Pill value={s.byType[t].latest} /></div><div className="flex gap-2 mt-3"><button className="btn btn-ghost flex-1" onClick={() => setType(t)}>Review</button><button className="btn btn-green flex-1" disabled={!!busy || !sim} onClick={() => sim && start({ setId: sim.id, mode: 'targeted' })}>Practise similar</button></div></div>; })}</div>
      <div className="flex flex-wrap gap-1.5 mb-3"><button className={`btn !py-1 !px-3 ${type === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setType('all')}>All ({all.length})</button>{types.map(t => <button key={t} className={`btn !py-1 !px-3 ${type === t ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setType(t)}>{TYPES[t].label}</button>)}</div>
      <div className="card divide-y divide-[var(--line)]">{list.slice(0, 150).map((m, i) => <div key={i} className="p-4 text-sm"><div className="flex flex-wrap justify-between gap-2"><div className="font-semibold">{m.label}</div><Link href={`/student/attempt/${m.attempt}`} className="text-xs text-teal-brand">{m.title} · {new Date(m.when).toLocaleDateString()}</Link></div><div className="mt-1"><span className="muted">Your answer: </span><span className="text-red-600">{m.given}</span></div><details open={!hide} className="mt-1"><summary className="cursor-pointer text-teal-brand font-semibold text-xs">{hide ? 'Show correct answer' : 'Correct answer'}</summary><div className="mt-1"><span className="text-emerald-700 dark:text-emerald-400 font-semibold">{m.expected}</span>{m.note && <div className="muted text-xs mt-0.5">{m.note}</div>}</div></details></div>)}</div></>}
  </div>;
}
