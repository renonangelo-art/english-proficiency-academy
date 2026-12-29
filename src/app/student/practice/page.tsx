'use client';
import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import * as I from 'lucide-react';
import { useMe } from '@/components/Shell';
import { useStudent, useStart } from '@/lib/useStudent';
import { summarise, mistakes, done } from '@/lib/stats';
import { TYPES, TYPE_ORDER, levelOf, type SetType } from '@/lib/spec';
import { Spinner, Err, PageTitle, Pill, Bar, Tag, Modal } from '@/components/ui';
import Link from 'next/link';

const MODES = [['practice', 'Practice Mode', 'Untimed, with learning support and full explanations.'], ['timed', 'Timed Mode', 'Follows the DET time limits and playback restrictions.'], ['targeted', 'Targeted Practice', 'Activities chosen from your weakest areas and past mistakes.']] as const;
function Inner() {
  const { profile } = useMe(); const { data, error } = useStudent(profile.id); const { start, busy, error: startErr } = useStart(); const q = useSearchParams(); const router = useRouter();
  const [mode, setMode] = useState<string>(q.get('mode') || 'practice'); const open = q.get('type') as SetType | null;
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const s = summarise(data.attempts, data.sets.length); const miss = mistakes(data.attempts);
  const setInfo = (id: string) => { const list = data.attempts.filter(a => a.set_id === id); const fin = list.filter(done); const sc = fin.filter(a => a.score != null).map(a => a.score as number); return { open: list.find(a => !done(a) && !a.assignment_id), last: fin[fin.length - 1], prev: sc.length ? sc[sc.length - 1] : null, best: sc.length ? Math.max(...sc) : null, n: fin.length }; };
  const order = mode === 'targeted' ? [...TYPE_ORDER].sort((a, b) => (s.byType[a].average ?? 101) - (s.byType[b].average ?? 101) || miss.filter(m => m.type === b).length - miss.filter(m => m.type === a).length) : TYPE_ORDER;
  const sets = open ? data.sets.filter(x => x.type === open) : [];
  return <div>
    <PageTitle title="Practice Test Centre" sub="11 question types · 110 practice sets · four levels from B2 to C1+" />
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">{MODES.map(([k, name, desc]) => <button key={k} onClick={() => setMode(k)} aria-pressed={mode === k} className={`card p-4 text-left transition ${mode === k ? '!border-teal-brand ring-2 ring-teal-500/30' : ''}`}><div className="font-bold text-sm">{name}</div><div className="text-xs muted mt-1">{desc}</div></button>)}
      <Link href="/student/mocks" className="card p-4 text-left"><div className="font-bold text-sm">Mock Test Mode</div><div className="text-xs muted mt-1">A full mixed-question simulation of the examination.</div></Link></div>
    {mode === 'targeted' && <div className="card p-4 mb-4 text-sm">{s.scored.length ? <>Question types are ordered from your weakest to your strongest. Within each type, sets you have not tried or scored lowest on appear first. You have <strong>{miss.length}</strong> recorded mistakes to work on.</> : 'Complete a few practice sets first, and this mode will prioritise your weakest areas.'}</div>}
    <Err msg={startErr} />
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{order.map((t, rank) => { const sp = TYPES[t]; const Ico = (I as any)[sp.icon] || I.Circle; const bt = s.byType[t]; const all = data.sets.filter(x => x.type === t); const inProg = data.attempts.find(a => a.set_type === t && !done(a) && !a.assignment_id);
      const nextSet = all.find(x => !setInfo(x.id).n && !x.locked) || all[0];
      return <div key={t} className="card p-5 flex flex-col">
        <div className="flex items-start gap-3"><div className="w-11 h-11 rounded-xl bg-teal-500/15 text-teal-brand grid place-items-center shrink-0"><Ico size={22} /></div><div className="min-w-0"><div className="font-bold">{sp.label}</div><div className="text-xs muted">{sp.short}</div></div>{mode === 'targeted' && rank < 3 && bt.average != null && <Tag tone="red">Priority</Tag>}</div>
        <div className="grid grid-cols-3 gap-2 text-center mt-4 text-xs"><div><div className="font-bold text-sm">{all.length}</div><div className="muted">sets</div></div><div><div className="font-bold text-sm">{bt.latest == null ? '—' : `${bt.latest}%`}</div><div className="muted">previous</div></div><div><div className="font-bold text-sm">{bt.best == null ? '—' : `${bt.best}%`}</div><div className="muted">best</div></div></div>
        <div className="mt-3"><div className="flex justify-between text-xs muted mb-1"><span>{bt.sets} of {all.length} completed</span><span>B2 → C1+ · {sp.timing}</span></div><Bar value={(bt.sets / Math.max(1, all.length)) * 100} color="#0d9488" /></div>
        <div className="flex flex-wrap gap-2 mt-4">{inProg ? <Link className="btn btn-green flex-1" href={`/student/run/${inProg.id}`}>Continue</Link> : <button className="btn btn-green flex-1" disabled={!!busy || !nextSet} onClick={() => nextSet && start({ setId: nextSet.id, mode })}>{bt.count ? 'Next set' : 'Start Practice'}</button>}<button className="btn btn-ghost flex-1" onClick={() => router.push(`/student/practice?type=${t}`)}>All sets</button></div>
      </div>; })}</div>
    <Modal open={!!open} onClose={() => router.push('/student/practice')} title={open ? `${TYPES[open].label} — practice sets` : ''} wide>
      {open && <><p className="text-sm muted mb-3">{TYPES[open].instructions}</p><div className="space-y-2 max-h-[60vh] overflow-auto pr-1">{(mode === 'targeted' ? [...sets].sort((a, b) => (setInfo(a.id).best ?? -1) - (setInfo(b.id).best ?? -1)) : sets).map(x => { const inf = setInfo(x.id); return <div key={x.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--line)] p-3">
        <div className="flex-1 min-w-48"><div className="font-semibold text-sm">{x.title} {x.locked && <Tag tone="slate">Locked</Tag>}</div><div className="text-xs muted">Set {x.set_no} · {levelOf(x.set_no)} · about {x.est_minutes} min · {x.topic}</div></div>
        <div className="text-xs text-right"><div>{inf.n ? <Tag tone="green">Completed ×{inf.n}</Tag> : inf.open ? <Tag tone="amber">In progress</Tag> : <Tag>Not started</Tag>}</div><div className="mt-1 muted">Previous {inf.prev == null ? '—' : `${inf.prev}%`} · Best {inf.best == null ? '—' : `${inf.best}%`}</div></div>
        <div className="flex gap-2">{inf.open ? <Link className="btn btn-green" href={`/student/run/${inf.open.id}`}>Continue</Link> : <button className="btn btn-green" disabled={!!busy || x.locked} onClick={() => start({ setId: x.id, mode })}>{inf.n ? 'Retake' : 'Start'}</button>}{inf.last && <Link className="btn btn-ghost" href={`/student/attempt/${inf.last.id}`}>Review</Link>}</div></div>; })}</div>
        <p className="text-xs muted mt-3">Mode: <strong>{MODES.find(m => m[0] === mode)?.[1]}</strong>. Change the mode on the Practice Test Centre page.</p></>}
    </Modal>
  </div>;
}
export default function Practice() { return <Suspense fallback={<Spinner />}><Inner /></Suspense>; }
