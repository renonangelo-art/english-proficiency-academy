'use client';
import Link from 'next/link';
import { Flame, Target, Clock, CheckCircle2, Bell, Sparkles } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { useMe } from '@/components/Shell';
import { useStudent } from '@/lib/useStudent';
import { summarise, timeline, fmtTime, done } from '@/lib/stats';
import { TYPES, SKILLS, type SetType } from '@/lib/spec';
import { Spinner, Err, Stat, Ring, Bar, Pill, PageTitle, Empty, Tag, Disclaimer } from '@/components/ui';
import { supa } from '@/lib/supa';

export default function Dashboard() {
  const { profile } = useMe(); const { data, error, reload } = useStudent(profile.id);
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const s = summarise(data.attempts, data.sets.length); const tl = timeline(data.attempts, 'day').slice(-14);
  const doneIds = new Set(s.fin.map(a => a.assignment_id + ':' + (a.set_id || a.mock_id)));
  const upcoming = data.assignments.filter(a => new Date(a.available_from) <= new Date()).map(a => { const targets = a.mock_id ? [a.mock_id] : a.set_ids; const left = targets.filter((t: string) => !doneIds.has(a.id + ':' + t)).length; return { ...a, left, total: targets.length }; }).filter(a => a.left > 0).slice(0, 4);
  const recs = (s.weakest.length ? s.weakest : (['read_select', 'listen_type', 'write_photo'] as SetType[])).map(t => { const tried = new Set(s.fin.filter(a => a.set_type === t).map(a => a.set_id)); return data.sets.find(x => x.type === t && !tried.has(x.id) && !x.locked) || data.sets.find(x => x.type === t); }).filter(Boolean).slice(0, 3);
  const feedback = s.fin.filter(a => a.feedback_released && a.teacher_feedback?.comment).slice(-2).reverse(); const unread = data.notes.filter(n => !n.read);
  const goalPct = Math.min(100, Math.round((s.today / Math.max(1, profile.daily_goal)) * 100));
  return <div>
    <PageTitle title={`Welcome back, ${profile.full_name.split(' ')[0]}`} sub="Practise with purpose. Track your progress. Achieve your target." right={<Link href="/student/practice" className="btn btn-green">Start practising</Link>} />
    {unread.length > 0 && <div className="card p-4 mb-4 border-teal-brand"><div className="flex items-center gap-2 font-semibold text-sm"><Bell size={16} className="text-teal-brand" /> Reminders from your teacher</div>{unread.map(n => <div key={n.id} className="flex items-start justify-between gap-3 mt-2 text-sm"><span>{n.message}</span><button className="text-xs text-teal-brand font-semibold whitespace-nowrap" onClick={async () => { await supa().from('notifications').update({ read: true }).eq('id', n.id); reload(); }}>Mark as read</button></div>)}</div>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Stat label="Target DET score" value={profile.target_score} sub="set by your teacher" icon={<Target size={18} />} />
      <Stat label="Average practice score" value={s.average == null ? '—' : `${s.average}%`} sub={<Pill value={s.average} />} />
      <Stat label="Accuracy rate" value={s.accuracy == null ? '—' : `${s.accuracy}%`} sub="auto-marked questions" icon={<CheckCircle2 size={18} />} />
      <Stat label="Total practice time" value={fmtTime(s.seconds)} sub={`${s.fin.length} attempts`} icon={<Clock size={18} />} />
    </div>
    <div className="grid lg:grid-cols-3 gap-4 mt-4">
      <div className="card p-5 flex items-center gap-5"><Ring value={s.completion} size={110} label="complete" color="#0d9488" /><div><div className="font-bold">Library completion</div><div className="text-sm muted">{s.setsDone} completed · {s.remaining} remaining</div><div className="text-sm mt-2 flex items-center gap-1"><Flame size={16} className="text-orange-500" /> {s.streak}-day streak</div><div className="text-sm muted">Level {s.level} · {s.xp} XP</div></div></div>
      <div className="card p-5"><div className="font-bold">Today’s goal</div><div className="text-sm muted mb-3">{s.today} of {profile.daily_goal} activities completed</div><Bar value={goalPct} color="#059669" />{goalPct >= 100 && <div className="text-sm text-emerald-brand mt-2 flex items-center gap-1"><Sparkles size={14} /> Goal achieved — well done!</div>}
        <div className="font-bold mt-5">Current performance</div><p className="text-xs muted mt-1">Average of your internal practice percentages. This is not a DET score and is not converted into one.</p></div>
      <div className="card p-5"><div className="font-bold mb-2">Upcoming assignments</div>{upcoming.length ? upcoming.map(a => <Link key={a.id} href="/student/assignments" className="block py-2 border-b border-[var(--line)] last:border-0"><div className="text-sm font-semibold">{a.title}</div><div className="text-xs muted">{a.due_at ? `Due ${new Date(a.due_at).toLocaleString()}` : 'No deadline'} · {a.left} of {a.total} left {a.due_at && new Date(a.due_at) < new Date() && <Tag tone="red">Overdue</Tag>}</div></Link>) : <Empty>No assignments waiting.</Empty>}</div>
    </div>
    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div className="card p-5"><div className="font-bold mb-3">Score trend (last 14 practice days)</div>{tl.length ? <div className="h-56"><ResponsiveContainer><LineChart data={tl}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis dataKey="period" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="average" name="Average %" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 3 }} connectNulls /></LineChart></ResponsiveContainer></div> : <Empty>Complete a practice set to see your trend.</Empty>}</div>
      <div className="card p-5"><div className="font-bold mb-3">Skills profile</div>{s.scored.length ? <div className="h-56"><ResponsiveContainer><RadarChart data={SKILLS.map(k => ({ skill: k, value: s.skills[k] ?? 0 }))}><PolarGrid stroke="var(--line)" /><PolarAngleAxis dataKey="skill" tick={{ fontSize: 10 }} /><Radar dataKey="value" stroke="#0f2a4a" fill="#0d9488" fillOpacity={0.35} /></RadarChart></ResponsiveContainer></div> : <Empty>No scored activities yet.</Empty>}</div>
    </div>
    <div className="grid lg:grid-cols-3 gap-4 mt-4">
      <div className="card p-5"><div className="font-bold mb-2">Strengths</div>{s.strongest.length ? s.strongest.map(t => <div key={t} className="flex justify-between items-center py-1.5 text-sm"><span>{TYPES[t].label}</span><Pill value={s.byType[t].average} /></div>) : <Empty>Not enough data yet.</Empty>}<div className="font-bold mt-4 mb-2">Areas for improvement</div>{s.weakest.length ? s.weakest.map(t => <div key={t} className="flex justify-between items-center py-1.5 text-sm"><span>{TYPES[t].label}</span><Pill value={s.byType[t].average} /></div>) : <Empty>Not enough data yet.</Empty>}</div>
      <div className="card p-5"><div className="font-bold mb-2">Recommended for you</div>{recs.map((r: any) => <Link key={r.id} href={`/student/practice?type=${r.type}`} className="block py-2 border-b border-[var(--line)] last:border-0"><div className="text-sm font-semibold">{r.title}</div><div className="text-xs muted">{TYPES[r.type as SetType].label} · {r.level} · about {r.est_minutes} min</div></Link>)}<Link href="/student/practice?mode=targeted" className="btn btn-ghost mt-3 w-full">Open Targeted Practice</Link></div>
      <div className="card p-5"><div className="font-bold mb-2">Recent activity</div>{s.fin.length ? s.fin.slice(-5).reverse().map(a => <Link key={a.id} href={`/student/attempt/${a.id}`} className="flex justify-between items-center py-1.5 text-sm border-b border-[var(--line)] last:border-0"><span className="truncate pr-2">{a.mock_id ? `Mock Examination ${a.mock_id.split('-')[1]}` : a.result?.sections?.[0]?.title}</span>{a.score != null ? <Pill value={a.score} /> : <Tag tone="amber">Pending</Tag>}</Link>) : <Empty>Nothing yet — start your first practice set.</Empty>}
        {data.attempts.some(a => !done(a)) && <div className="mt-3"><div className="label">In progress</div>{data.attempts.filter(a => !done(a)).slice(-3).map(a => <Link key={a.id} href={`/student/run/${a.id}`} className="block text-sm text-teal-brand font-semibold py-1">Continue {a.mock_id ? 'mock examination' : data.sets.find(x => x.id === a.set_id)?.title} →</Link>)}</div>}</div>
    </div>
    {feedback.length > 0 && <div className="card p-5 mt-4"><div className="font-bold mb-2">Latest teacher feedback</div>{feedback.map(a => <Link key={a.id} href={`/student/attempt/${a.id}`} className="block py-2 border-b border-[var(--line)] last:border-0"><div className="text-sm font-semibold">{a.result?.sections?.[0]?.title}</div><p className="text-sm muted line-clamp-2">{a.teacher_feedback.comment}</p></Link>)}</div>}
    <Disclaimer className="mt-6" />
  </div>;
}
