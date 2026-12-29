'use client';
import { useState } from 'react';
import { useTeacher } from '@/lib/useTeacher';
import { supa } from '@/lib/supa';
import { summarise } from '@/lib/stats';
import { Spinner, Err, PageTitle, Pill, Empty } from '@/components/ui';
export default function Classes() {
  const { data, error, reload } = useTeacher(); const [name, setName] = useState(''); const [err, setErr] = useState(''); const [open, setOpen] = useState<string | null>(null);
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const add = async () => { if (!name.trim()) return; const { error } = await supa().from('classes').insert({ name: name.trim() }); if (error) return setErr(error.code === '23505' ? 'A class with that name already exists.' : error.message); setName(''); setErr(''); reload(); };
  const rename = async (c: any) => { const n = prompt('New class name', c.name); if (!n?.trim()) return; const { error } = await supa().from('classes').update({ name: n.trim() }).eq('id', c.id); if (error) setErr(error.message); reload(); };
  const del = async (c: any) => { if (!confirm(`Delete the class “${c.name}”? Its students are kept but become unassigned, and class-wide assignments for it are removed.`)) return; const { error } = await supa().from('classes').delete().eq('id', c.id); if (error) setErr(error.message); reload(); };
  const move = async (sid: string, cid: string) => { await supa().from('profiles').update({ class_id: cid || null }).eq('id', sid); reload(); };
  const unassigned = data.students.filter(s => !s.class_id && !s.archived);
  return <div><PageTitle title="Class Management" sub="Organise students into classes or groups" /><Err msg={err} />
    <div className="card p-4 mb-4 flex gap-2 max-w-lg"><input className="input" placeholder="New class name, e.g. DET Prep 9A" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} /><button className="btn btn-green whitespace-nowrap" onClick={add}>Add class</button></div>
    <div className="grid md:grid-cols-2 gap-4">{data.classes.map(c => { const members = data.students.filter(s => s.class_id === c.id && !s.archived); const sc = summarise(data.attempts.filter(a => members.some(m => m.id === a.student_id)), data.sets.length);
      return <div key={c.id} className="card p-5"><div className="flex justify-between items-start gap-2"><div><div className="font-bold text-lg">{c.name}</div><div className="text-sm muted">{members.length} student{members.length === 1 ? '' : 's'}</div></div><Pill value={sc.average} /></div>
        <div className="flex gap-2 mt-3"><button className="btn btn-ghost !py-1" onClick={() => setOpen(open === c.id ? null : c.id)}>{open === c.id ? 'Hide students' : 'Manage students'}</button><button className="btn btn-ghost !py-1" onClick={() => rename(c)}>Rename</button><button className="btn btn-ghost !py-1 text-red-600" onClick={() => del(c)}>Delete</button></div>
        {open === c.id && <div className="mt-3 border-t border-[var(--line)] pt-3">{members.map(m => <div key={m.id} className="flex justify-between items-center py-1 text-sm"><span>{m.full_name}</span><select className="input !w-auto !py-1" value={c.id} onChange={e => move(m.id, e.target.value)}>{data.classes.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="">Remove from class</option></select></div>)}{!members.length && <Empty>No students in this class.</Empty>}
          {unassigned.length > 0 && <div className="mt-2"><label className="label">Add an unassigned student</label><select className="input" value="" onChange={e => e.target.value && move(e.target.value, c.id)}><option value="">Choose…</option>{unassigned.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select></div>}</div>}</div>; })}</div>
    {!data.classes.length && <div className="card"><Empty>No classes yet.</Empty></div>}</div>;
}
