'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supa, api } from './supa';
import type { Attempt } from './stats';
export type SetRow = { id: string; type: string; set_no: number; title: string; level: string; topic: string; est_minutes: number; locked: boolean };
export function useStudent(studentId: string) {
  const [d, setD] = useState<{ sets: SetRow[]; attempts: Attempt[]; assignments: any[]; mocks: any[]; notes: any[] } | null>(null); const [error, setError] = useState('');
  const load = useCallback(async () => {
    const s = supa();
    const [sets, attempts, assignments, mocks, notes] = await Promise.all([
      s.from('question_sets').select('id,type,set_no,title,level,topic,est_minutes,locked').eq('published', true).order('set_no'),
      s.from('attempts').select('id,student_id,set_id,mock_id,assignment_id,set_type,mode,status,score,auto_score,time_spent,started_at,submitted_at,result,teacher_feedback,ai_feedback,feedback_released,revision_of').eq('student_id', studentId).order('started_at'),
      s.from('assignments').select('*').order('due_at'), s.from('mock_exams').select('*').eq('published', true).order('id'), s.from('notifications').select('*').eq('student_id', studentId).order('created_at', { ascending: false }).limit(30)]);
    const e = sets.error || attempts.error || assignments.error || mocks.error; if (e) return setError(e.message);
    setD({ sets: sets.data as any, attempts: attempts.data as any, assignments: assignments.data || [], mocks: (mocks.data || []).sort((a: any, b: any) => Number(a.id.split('-')[1]) - Number(b.id.split('-')[1])), notes: notes.data || [] });
  }, [studentId]);
  useEffect(() => { load(); }, [load]);
  return { data: d, error, reload: load };
}
export function useStart() {
  const router = useRouter(); const [busy, setBusy] = useState(''); const [error, setError] = useState('');
  const start = async (body: { setId?: string; mockId?: string; mode?: string; assignmentId?: string; revisionOf?: string }) => { setBusy(body.setId || body.mockId || 'x'); setError(''); try { const { attempt } = await api('/api/attempt', { action: 'start', ...body }); router.push(`/student/run/${attempt.id}`); } catch (e: any) { setError(e.message); setBusy(''); } };
  return { start, busy, error };
}
