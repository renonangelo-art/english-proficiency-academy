'use client';
import { useCallback, useEffect, useState } from 'react';
import { supa } from './supa';
import type { Attempt } from './stats';
import type { Profile } from '@/components/Shell';
export type TData = { students: Profile[]; classes: { id: string; name: string }[]; attempts: Attempt[]; sets: any[]; assignments: any[]; mocks: any[]; settings: Record<string, any> };
export function useTeacher() {
  const [data, setData] = useState<TData | null>(null); const [error, setError] = useState('');
  const load = useCallback(async () => {
    const s = supa(); const all = async (q: any) => { const out: any[] = []; for (let from = 0; ; from += 1000) { const { data, error } = await q.range(from, from + 999); if (error) throw error; out.push(...data); if (data.length < 1000) break; } return out; };
    try {
      const [students, classes, attempts, sets, assignments, mocks, settings] = await Promise.all([
        all(s.from('profiles').select('*').eq('role', 'student').order('full_name')), all(s.from('classes').select('*').order('name')),
        all(s.from('attempts').select('id,student_id,set_id,mock_id,assignment_id,set_type,mode,status,score,auto_score,time_spent,started_at,submitted_at,result,teacher_feedback,feedback_released,revision_of').order('started_at')),
        all(s.from('question_sets').select('id,type,set_no,title,level,topic,est_minutes,published,locked,edited').order('set_no')), all(s.from('assignments').select('*').order('created_at', { ascending: false })), all(s.from('mock_exams').select('*').order('created_at')), all(s.from('app_settings').select('*'))]);
      setData({ students, classes, attempts, sets, assignments, mocks, settings: Object.fromEntries(settings.map((x: any) => [x.key, x.value])) });
    } catch (e: any) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  return { data, error, reload: load };
}
export const className = (d: TData, id: string | null) => d.classes.find(c => c.id === id)?.name || '—';
