'use client';
import Link from 'next/link';
import { ResponsiveContainer, BarChart, Bar as RBar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, LineChart, Line } from 'recharts';
import { useTeacher, className } from '@/lib/useTeacher';
import { summarise, timeline, done } from '@/lib/stats';
import { TYPES, TYPE_ORDER, band, type SetType } from '@/lib/spec';
import { Spinner, Err, Stat, PageTitle, Pill, DataTable, Tag, Empty, Disclaimer } from '@/components/ui';

export default function TDash() {
  const { data, error } = useTeacher(); if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const benchmark = data.settings.benchmark ?? 85; const active = data.students.filter(s => !s.archived); const week = Date.now() - 7 * 864e5;
  const per = active.map(st => { const at = data.attempts.filter(a => a.student_id === st.id); const s = summarise(at, data.sets.length); const c1 = s.scored.filter(a => /-(7|8|9|10)$/.test(a.set_id || '')).map(a => a.score as number); return { st, s, c1avg: c1.length ? c1.reduce((a, b) => a + b, 0) / c1.length : null, recent: at.some(a => done(a) && +new Date(a.submitted_at!) > week) }; });
  const fin = data.attempts.filter(done); const scored = fin.filter(a => a.score != null); const avg = scored.length ? Math.round(scored.reduce((s, a) => s + (a.score as number), 0) / scored.length) : null;
  const pending = fin.filter(a => a.status === 'pending_review'); const now = new Date();
  const overdue = data.assignments.filter(a => a.due_at && new Date(a.due_at) < now).flatMap(a => { const targets = a.mock_id ? [a.mock_id] : a.set_ids; const who = active.filter(s => (a.student_id ? a.student_id === s.id : a.class_id === s.class_id)); return who.filter(s => targets.some((t: string) => !fin.some(x => x.assignment_id === a.id && x.student_id === s.id && (x.set_id === t || x.mock_id === t)))).map(s => ({ a, s })); });
  const typeAvg = TYPE_ORDER.map(t => { const xs = scored.filter(a => a.set_type === t).map(a => a.score as number); return { t, name: TYPES[t].label, average: xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null, n: xs.length }; });
  const hardest = typeAvg.filter(x => x.average != null).sort((a, b) => a.average! - b.average!).slice(0, 3);
  const completion = per.length ? Math.round(per.reduce((s, p) => s + p.s.completion, 0) / per.length) : 0; const support = per.filter(p => p.s.average != null && p.s.average < 60); const reached = per.filter(p => p.c1avg != null && p.c1avg >= benchmark);
  const name = (id: string) => data.students.find(s => s.id === id)?.full_name || 'Unknown';
  return <div><PageTitle title="Teacher Dashboard" sub="Class overview, pending assessments and recent activity" right={<Link className="btn btn-green" href="/teacher/assessment">Assessment Centre{pending.length ? ` (${pending.length})` : ''}</Link>} />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Stat label="Students" value={active.length} sub={`${per.filter(p => p.recent).length} active this week · ${per.filter(p => !p.recent).length} inactive`} />
      <Stat label="Class average" value={avg == null ? '—' : `${avg}%`} sub={<Pill value={avg} />} />
      <Stat label="Practice completion" value={`${completion}%`} sub="average share of the 110-set library" />
      <Stat label="Pending assessments" value={pending.length} sub="writing and speaking to review" />
      <Stat label="Reached benchmark" value={reached.length} sub={`C1-level average ≥ ${benchmark}%`} />
      <Stat label="Need extra support" value={support.length} sub="average below 60%" />
      <Stat label="Overdue assignments" value={overdue.length} sub="student–assignment pairs" />
      <Stat label="Most challenging type" value={<span className="text-base">{hardest[0]?.name || '—'}</span>} sub={hardest[0] ? `${hardest[0].average}% average` : undefined} />
    </div>
    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div className="card p-5"><div className="font-bold mb-3">Average by question type</div><div className="h-80"><ResponsiveContainer><BarChart data={typeAvg.map(x => ({ ...x, average: x.average ?? 0 }))} layout="vertical" margin={{ left: 40 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} /><Tooltip /><RBar dataKey="average" name="Average %" radius={[0, 6, 6, 0]}>{typeAvg.map(x => <Cell key={x.t} fill={band(x.average).color} />)}</RBar></BarChart></ResponsiveContainer></div></div>
      <div className="card p-5"><div className="font-bold mb-3">Class activity by week</div>{fin.length ? <div className="h-80"><ResponsiveContainer><LineChart data={timeline(data.attempts, 'week')}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis dataKey="period" tick={{ fontSize: 11 }} /><YAxis yAxisId="l" domain={[0, 100]} tick={{ fontSize: 11 }} /><YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} /><Tooltip /><Line yAxisId="l" dataKey="average" name="Average %" stroke="#0d9488" strokeWidth={2.5} connectNulls /><Line yAxisId="r" dataKey="attempts" name="Attempts" stroke="#0f2a4a" strokeDasharray="4 3" /></LineChart></ResponsiveContainer></div> : <Empty>No submissions yet.</Empty>}</div>
    </div>
    <div className="card p-5 mt-4"><div className="font-bold mb-3">Students</div><DataTable rows={per.map(p => ({ id: p.st.id, name: p.st.full_name, cls: className(data, p.st.class_id), avg: p.s.average, done: p.s.setsDone, pending: p.s.pending, last: p.st.last_active, target: p.st.target_score }))} search={r => `${r.name} ${r.cls}`} onRow={r => (location.href = `/teacher/students/${r.id}`)} cols={[{ key: 'name', label: 'Student' }, { key: 'cls', label: 'Class' }, { key: 'target', label: 'Target' }, { key: 'avg', label: 'Average', render: r => <Pill value={r.avg} /> }, { key: 'done', label: 'Sets done' }, { key: 'pending', label: 'Pending', render: r => (r.pending ? <Tag tone="amber">{r.pending}</Tag> : '—') }, { key: 'last', label: 'Last active', render: r => (r.last ? new Date(r.last).toLocaleDateString() : 'Never') }]} empty="No students yet. Add them in Student Management." /></div>
    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div className="card p-5"><div className="font-bold mb-2">Recent student activity</div>{fin.length ? fin.slice(-10).reverse().map(a => <Link key={a.id} href={`/teacher/assessment/${a.id}`} className="flex justify-between items-center gap-2 py-1.5 text-sm border-b border-[var(--line)] last:border-0"><span className="truncate"><strong>{name(a.student_id)}</strong> · {a.mock_id ? 'Mock examination' : TYPES[a.set_type as SetType]?.label}</span>{a.score != null ? <Pill value={a.score} /> : <Tag tone="amber">Pending</Tag>}</Link>) : <Empty>Nothing yet.</Empty>}</div>
      <div className="card p-5"><div className="font-bold mb-2">Students requiring additional support</div>{support.length ? support.map(p => <Link key={p.st.id} href={`/teacher/students/${p.st.id}`} className="flex justify-between py-1.5 text-sm border-b border-[var(--line)] last:border-0"><span>{p.st.full_name}</span><Pill value={p.s.average} /></Link>) : <Empty>No student is currently below 60%.</Empty>}<div className="font-bold mt-4 mb-2">Overdue</div>{overdue.length ? overdue.slice(0, 8).map((o, i) => <div key={i} className="flex justify-between py-1.5 text-sm border-b border-[var(--line)] last:border-0"><span>{o.s.full_name}</span><span className="muted">{o.a.title}</span></div>) : <Empty>Nothing overdue.</Empty>}</div>
    </div><Disclaimer className="mt-6" /></div>;
}
