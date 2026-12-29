'use client';
import { Award, Flame, Lock, Trophy, Target } from 'lucide-react';
import { useMe } from '@/components/Shell';
import { useStudent } from '@/lib/useStudent';
import { summarise, BADGES, timeline } from '@/lib/stats';
import { TYPES, TYPE_ORDER } from '@/lib/spec';
import { Spinner, Err, PageTitle, Stat, Bar } from '@/components/ui';
export default function Achievements() {
  const { profile } = useMe(); const { data, error } = useStudent(profile.id);
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const s = summarise(data.attempts, data.sets.length); const week = timeline(data.attempts, 'week').slice(-1)[0]; const now = new Date(); const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7)); const thisWeek = week && week.period === monday.toLocaleDateString('en-CA') ? week.attempts : 0;
  const typesThisWeek = new Set(s.fin.filter(a => new Date(a.submitted_at!) >= new Date(monday.toDateString())).map(a => a.set_type)).size;
  const reached = s.scored.some(a => /-(7|8|9|10)$/.test(a.set_id || '')) && (() => { const c = s.scored.filter(a => /-(7|8|9|10)$/.test(a.set_id || '')).map(a => a.score as number); return c.reduce((a, b) => a + b, 0) / c.length >= 85; })();
  const next = [10, 25, 50, 75, 110].find(m => m > s.setsDone) || 110;
  return <div><PageTitle title="Achievements" sub="Streaks, experience points, badges and personal bests" />
    {reached && <div className="card p-5 mb-4 !border-emerald-500 bg-emerald-500/10 flex items-center gap-3"><Trophy className="text-emerald-600" /><div><div className="font-bold">Readiness benchmark reached</div><div className="text-sm muted">Your C1-level practice average is 85% or higher. Outstanding, sustained work.</div></div></div>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3"><Stat label="Experience points" value={`${s.xp} XP`} sub={`Level ${s.level} · ${250 - (s.xp % 250)} XP to next level`} /><Stat label="Current streak" value={`${s.streak} day${s.streak === 1 ? '' : 's'}`} sub={`Best: ${s.bestStreak}`} icon={<Flame size={18} />} /><Stat label="Daily goal" value={`${s.today} / ${profile.daily_goal}`} sub="activities today" icon={<Target size={18} />} /><Stat label="Badges earned" value={`${BADGES.filter(b => b.test(s)).length} / ${BADGES.length}`} icon={<Award size={18} />} /></div>
    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div className="card p-5"><div className="font-bold mb-3">Weekly challenges</div>{[['Complete 5 activities this week', thisWeek, 5], ['Practise 4 different question types this week', typesThisWeek, 4], ['Keep a 5-day streak', s.streak, 5]].map(([label, v, goal]) => <div key={label as string} className="mb-3"><div className="flex justify-between text-sm mb-1"><span>{label}</span><span className="font-semibold">{Math.min(v as number, goal as number)} / {goal}</span></div><Bar value={((v as number) / (goal as number)) * 100} color="#059669" /></div>)}
        <div className="font-bold mt-5 mb-1">Next completion milestone</div><div className="text-sm muted mb-1">{s.setsDone} of {next} practice sets</div><Bar value={(s.setsDone / next) * 100} color="#0d9488" /></div>
      <div className="card p-5"><div className="font-bold mb-3">Personal best records</div><table className="tbl"><tbody>{TYPE_ORDER.map(t => <tr key={t}><td>{TYPES[t].label}</td><td className="text-right font-semibold">{s.byType[t].best == null ? '—' : `${s.byType[t].best}%`}</td></tr>)}</tbody></table></div>
    </div>
    <div className="card p-5 mt-4"><div className="font-bold mb-3">Badges</div><div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">{BADGES.map(b => { const got = b.test(s); return <div key={b.id} className={`rounded-xl border p-3 text-center ${got ? 'border-emerald-500 bg-emerald-500/10' : 'border-[var(--line)] opacity-60'}`}>{got ? <Award className="mx-auto text-emerald-600" /> : <Lock className="mx-auto muted" size={20} />}<div className="font-semibold text-sm mt-1">{b.name}</div><div className="text-xs muted">{b.desc}</div></div>; })}</div></div>
  </div>;
}
