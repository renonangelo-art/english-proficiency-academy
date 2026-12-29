'use client';
import { useEffect, useState } from 'react';
import { useMe } from '@/components/Shell';
import { supa } from '@/lib/supa';
import { PageTitle, Err, Disclaimer } from '@/components/ui';
export default function Settings() {
  const { profile } = useMe(); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [cls, setCls] = useState('');
  useEffect(() => { if (profile.class_id) supa().from('classes').select('name').eq('id', profile.class_id).maybeSingle().then(({ data }) => setCls(data?.name || '')); }, [profile.class_id]);
  const save = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); setOk(''); if (pw.length < 8) return setErr('Use at least 8 characters.'); if (pw !== pw2) return setErr('The two passwords do not match.'); const { error } = await supa().auth.updateUser({ password: pw }); if (error) return setErr(error.message); setOk('Your password has been changed.'); setPw(''); setPw2(''); };
  return <div className="max-w-2xl"><PageTitle title="Account Settings" />
    <div className="card p-5"><div className="font-bold mb-3">Profile</div><dl className="grid grid-cols-2 gap-y-2 text-sm"><dt className="muted">Name</dt><dd>{profile.full_name}</dd><dt className="muted">Username</dt><dd>{profile.username}</dd><dt className="muted">Class</dt><dd>{cls || '—'}</dd><dt className="muted">Target DET score</dt><dd>{profile.target_score}</dd><dt className="muted">Daily goal</dt><dd>{profile.daily_goal} activities</dd></dl><p className="text-xs muted mt-3">Your teacher manages these details. Ask them if something needs to change.</p></div>
    <form onSubmit={save} className="card p-5 mt-4 space-y-3"><div className="font-bold">Change password</div><div><label className="label">New password</label><input type="password" className="input" value={pw} onChange={e => setPw(e.target.value)} autoComplete="new-password" /></div><div><label className="label">Repeat new password</label><input type="password" className="input" value={pw2} onChange={e => setPw2(e.target.value)} autoComplete="new-password" /></div><Err msg={err} />{ok && <p className="text-sm text-emerald-brand">{ok}</p>}<button className="btn btn-primary">Save password</button></form>
    <div className="card p-5 mt-4 text-sm"><div className="font-bold mb-1">Your privacy</div><p className="muted">Only you and your teacher can see your answers, recordings and results. Your account does not use an email address. Recordings are stored privately and are never public.</p></div><Disclaimer className="mt-5" /></div>;
}
