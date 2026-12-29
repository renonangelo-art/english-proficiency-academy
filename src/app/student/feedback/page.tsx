'use client';
import Link from 'next/link';
import { useMe } from '@/components/Shell';
import { useStudent } from '@/lib/useStudent';
import { done } from '@/lib/stats';
import { Spinner, Err, PageTitle, Empty, Pill, Tag } from '@/components/ui';
export default function Feedback() {
  const { profile } = useMe(); const { data, error } = useStudent(profile.id);
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const fin = data.attempts.filter(done).reverse(); const released = fin.filter(a => a.feedback_released); const pending = fin.filter(a => a.status === 'pending_review');
  const name = (a: any) => (a.mock_id ? `Mock Examination ${a.mock_id.split('-')[1]}` : a.result?.sections?.[0]?.title);
  return <div><PageTitle title="Teacher Feedback" sub="Comments, scores and recommendations released by your teacher" />
    {pending.length > 0 && <div className="card p-5 mb-4"><div className="font-bold mb-2">Waiting for review ({pending.length})</div>{pending.map(a => <Link key={a.id} href={`/student/attempt/${a.id}`} className="flex justify-between py-1.5 text-sm border-b border-[var(--line)] last:border-0"><span>{name(a)}</span><Tag tone="amber">Pending teacher review</Tag></Link>)}</div>}
    <div className="card p-5"><div className="font-bold mb-2">Released feedback</div>{released.length ? released.map(a => <Link key={a.id} href={`/student/attempt/${a.id}`} className="block py-3 border-b border-[var(--line)] last:border-0"><div className="flex flex-wrap justify-between gap-2"><span className="font-semibold text-sm">{name(a)}</span><span className="flex gap-2 items-center">{a.status === 'returned' && <Tag tone="amber">Revise and resubmit</Tag>}<Pill value={a.score} /></span></div>{a.teacher_feedback?.comment && <p className="text-sm muted mt-1 whitespace-pre-line">{a.teacher_feedback.comment}</p>}<div className="text-xs muted mt-1">{new Date(a.submitted_at!).toLocaleDateString()}</div></Link>) : <Empty>No feedback has been released yet.</Empty>}</div>
    {data.notes.length > 0 && <div className="card p-5 mt-4"><div className="font-bold mb-2">Reminders</div>{data.notes.map((n: any) => <div key={n.id} className="py-1.5 text-sm border-b border-[var(--line)] last:border-0"><span>{n.message}</span><span className="muted text-xs"> · {new Date(n.created_at).toLocaleDateString()}</span></div>)}</div>}
  </div>;
}
