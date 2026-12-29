'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supa } from '@/lib/supa';
import { Err } from '@/components/ui';
export default function Reset() {
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState(false); const router = useRouter();
  // Initialise the client on load so the recovery link in the address bar is turned into a session.
  useEffect(() => { supa().auth.getSession(); }, []);
  const save = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); if (pw.length < 8) return setErr('Use at least 8 characters.'); const { error } = await supa().auth.updateUser({ password: pw }); if (error) return setErr(error.message); setOk(true); setTimeout(() => router.replace('/login'), 1500); };
  return <div className="min-h-screen grid place-items-center p-6"><form onSubmit={save} className="card p-6 w-full max-w-sm space-y-4"><h1 className="text-xl font-bold">Choose a new password</h1><input type="password" className="input" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password" autoComplete="new-password" /><Err msg={err} />{ok && <p className="text-emerald-brand text-sm">Password updated. Redirecting…</p>}<button className="btn btn-primary w-full">Save password</button></form></div>;
}
