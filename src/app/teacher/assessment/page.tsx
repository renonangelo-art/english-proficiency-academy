'use client';
import { useState } from 'react';
import { useTeacher, className } from '@/lib/useTeacher';
import { done } from '@/lib/stats';
import { TYPES, type SetType } from '@/lib/spec';
import { Spinner, Err, PageTitle, DataTable, Pill, Tag } from '@/components/ui';
export default function Centre() {
  const { data, error } = useTeacher(); const [f, setF] = useState('pending');
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const fin = data.attempts.filter(done).reverse(); const rows = fin.filter(a => f === 'all' || (f === 'pending' ? a.status === 'pending_review' : f === 'returned' ? a.status === 'returned' : a.status === 'reviewed')).map(a => { const st = data.students.find(s => s.id === a.student_id); return { id: a.id, student: st?.full_name || 'Unknown', cls: st ? className(data, st.class_id) : '—', title: a.mock_id ? `Mock Examination ${a.mock_id.split('-')[1]}` : a.result?.sections?.[0]?.title, type: a.mock_id ? 'Mock examination' : TYPES[a.set_type as SetType]?.label, when: a.submitted_at, score: a.score, status: a.status, released: a.feedback_released }; });
  const n = (s: string) => fin.filter(a => a.status === s).length;
  return <div><PageTitle title="Assessment and Feedback Centre" sub="Review submissions, listen to recordings, adjust scores and release feedback" />
    <div className="flex flex-wrap gap-1.5 mb-3">{[['pending', `Pending review (${n('pending_review')})`], ['reviewed', `Reviewed (${n('reviewed')})`], ['returned', `Returned (${n('returned')})`], ['all', `All submissions (${fin.length})`]].map(([k, l]) => <button key={k} className={`btn !py-1.5 ${f === k ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setF(k)}>{l}</button>)}</div>
    <div className="card p-5"><DataTable rows={rows} search={r => `${r.student} ${r.title} ${r.type} ${r.cls}`} onRow={r => (location.href = `/teacher/assessment/${r.id}`)} empty={f === 'pending' ? 'Nothing is waiting for review.' : 'No submissions here.'} cols={[{ key: 'when', label: 'Submitted', render: r => new Date(r.when!).toLocaleString() }, { key: 'student', label: 'Student' }, { key: 'cls', label: 'Class' }, { key: 'title', label: 'Activity' }, { key: 'type', label: 'Type' }, { key: 'score', label: 'Score', render: r => <Pill value={r.score} /> }, { key: 'status', label: 'Status', render: r => (r.status === 'pending_review' ? <Tag tone="amber">Pending review</Tag> : r.status === 'returned' ? <Tag tone="amber">Returned for revision</Tag> : r.status === 'reviewed' ? <Tag tone="green">Reviewed · released</Tag> : <Tag>Auto-marked</Tag>) }]} /></div></div>;
}
