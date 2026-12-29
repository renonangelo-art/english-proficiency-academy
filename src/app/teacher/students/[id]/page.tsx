'use client';
import { use } from 'react';
import Link from 'next/link';
import { useTeacher, className } from '@/lib/useTeacher';
import { done } from '@/lib/stats';
import { TYPES, type SetType } from '@/lib/spec';
import { Spinner, Err, PageTitle, DataTable, Pill, Tag } from '@/components/ui';
import { ProgressView } from '@/app/student/progress/page';
export default function StudentProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const { data, error } = useTeacher(); if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const st = data.students.find(s => s.id === id); if (!st) return <Err msg="Student not found." />; const at = data.attempts.filter(a => a.student_id === id);
  return <div><PageTitle title={st.full_name} sub={`@${st.username} · ${className(data, st.class_id)} · Target DET ${st.target_score} · Last active ${st.last_active ? new Date(st.last_active).toLocaleString() : 'never'}`} right={<div className="flex gap-2"><Link className="btn btn-ghost" href="/teacher/students">All students</Link><Link className="btn btn-green" href={`/teacher/reports?student=${id}`}>Create parent report</Link></div>} />
    <ProgressView attempts={at} totalSets={data.sets.length} target={st.target_score} benchmark={data.settings.benchmark ?? 85} />
    <div className="card p-5 mt-4"><div className="font-bold mb-3">Complete assessment history</div><DataTable rows={at.filter(done).reverse().map(a => ({ id: a.id, when: a.submitted_at, title: a.mock_id ? `Mock Examination ${a.mock_id.split('-')[1]}` : a.result?.sections?.[0]?.title, type: a.mock_id ? 'Mock examination' : TYPES[a.set_type as SetType]?.label, mode: a.mode, score: a.score, status: a.status, time: a.time_spent }))} search={r => `${r.title} ${r.type}`} onRow={r => (location.href = `/teacher/assessment/${r.id}`)} cols={[{ key: 'when', label: 'Submitted', render: r => new Date(r.when!).toLocaleString() }, { key: 'title', label: 'Activity' }, { key: 'type', label: 'Type' }, { key: 'mode', label: 'Mode' }, { key: 'score', label: 'Score', render: r => <Pill value={r.score} /> }, { key: 'time', label: 'Time', render: r => `${Math.round(r.time / 60)} min` }, { key: 'status', label: 'Status', render: r => (r.status === 'pending_review' ? <Tag tone="amber">Pending review</Tag> : r.status === 'returned' ? <Tag tone="amber">Returned</Tag> : r.status === 'reviewed' ? <Tag tone="green">Reviewed</Tag> : <Tag>Auto-marked</Tag>) }]} empty="No submitted activities yet." /></div></div>;
}
