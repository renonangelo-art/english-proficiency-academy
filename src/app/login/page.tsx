'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, UserRound, Presentation } from 'lucide-react';
import { supa, configured, STUDENT_DOMAIN } from '@/lib/supa';
import { APP_NAME, TAGLINE } from '@/lib/spec';
import { Disclaimer, Err } from '@/components/ui';

export default function Login() {
  const router = useRouter(); const [role, setRole] = useState<'student' | 'teacher'>('student'); const [id, setId] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [forgot, setForgot] = useState(false);
  const go = async (uid: string) => { const { data: p } = await supa().from('profiles').select('role,archived').eq('id', uid).single(); if (!p || p.archived) { await supa().auth.signOut(); setErr('This account is not active. Please speak to your teacher.'); return; } router.replace(p.role === 'teacher' ? '/teacher' : '/student'); };
  useEffect(() => { if (configured) supa().auth.getSession().then(({ data }) => data.session && go(data.session.user.id)); }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setMsg(''); setBusy(true);
    try {
      if (!configured) throw new Error('The database is not connected yet. The site owner needs to connect Supabase in Vercel and redeploy.');
      const email = role === 'student' && !id.includes('@') ? `${id.trim().toLowerCase()}@${STUDENT_DOMAIN}` : id.trim();
      if (forgot) { const { error } = await supa().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset` }); if (error) throw error; setMsg('If that email belongs to a teacher account, a reset link has been sent.'); return; }
      const { data, error } = await supa().auth.signInWithPassword({ email, password: pw });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'The username or password is incorrect.' : error.message);
      const { data: p } = await supa().from('profiles').select('role').eq('id', data.user.id).single();
      if (p && p.role !== role) { await supa().auth.signOut(); throw new Error(`This is a ${p.role} account. Please use the ${p.role === 'teacher' ? 'Teacher' : 'Student'} Portal tab.`); }
      await go(data.user.id);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  return <div className="min-h-screen grid lg:grid-cols-2">
    <div className="hidden lg:flex flex-col justify-between bg-navy text-white p-12">
      <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-2xl bg-teal-brand grid place-items-center"><GraduationCap /></div><span className="font-semibold">English Proficiency Academy</span></div>
      <div><h1 className="text-4xl font-extrabold leading-tight">{APP_NAME}</h1><p className="mt-4 text-lg text-white/75">{TAGLINE}</p>
        <ul className="mt-8 space-y-2 text-white/80 text-sm"><li>• 110 practice sets across all 11 question types</li><li>• 10 full mixed mock examinations</li><li>• Detailed feedback and progress tracking</li></ul></div>
      <p className="text-xs text-white/50">Independent, unofficial practice platform.</p>
    </div>
    <div className="flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="lg:hidden mb-6"><h1 className="text-2xl font-extrabold">{APP_NAME}</h1><p className="muted text-sm">{TAGLINE}</p></div>
        <div className="card p-6">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg)] mb-5" role="tablist">{(['student', 'teacher'] as const).map(r => <button key={r} role="tab" aria-selected={role === r} onClick={() => { setRole(r); setForgot(false); setErr(''); setMsg(''); }} className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition ${role === r ? 'bg-[var(--card)] shadow text-teal-brand' : 'muted'}`}>{r === 'student' ? <UserRound size={16} /> : <Presentation size={16} />}{r === 'student' ? 'Student Portal' : 'Teacher Portal'}</button>)}</div>
          <form onSubmit={submit} className="space-y-4">
            <div><label className="label" htmlFor="id">{role === 'student' ? 'Username' : 'Email address'}</label><input id="id" className="input" autoComplete="username" value={id} onChange={e => setId(e.target.value)} required placeholder={role === 'student' ? 'e.g. nguyen.an' : 'you@school.edu.vn'} /></div>
            {!forgot && <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" className="input" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} required /></div>}
            <Err msg={err} />{msg && <div className="text-sm text-emerald-brand">{msg}</div>}
            <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : forgot ? 'Send reset link' : 'Sign in'}</button>
          </form>
          <div className="mt-4 text-sm">{role === 'teacher' ? <button className="text-teal-brand font-semibold" onClick={() => setForgot(!forgot)}>{forgot ? '← Back to sign in' : 'Forgot your password?'}</button> : <p className="muted">Forgot your password? Ask your teacher to reset it — student accounts do not use email, to protect your privacy.</p>}</div>
        </div>
        <Disclaimer className="mt-5" />
      </div>
    </div>
  </div>;
}
