'use client';
import { useState } from 'react';
import { useTeacher } from '@/lib/useTeacher';
import { supa } from '@/lib/supa';
import { Spinner, Err, PageTitle, Disclaimer } from '@/components/ui';
export default function TSettings() {
  const { data, error, reload } = useTeacher(); const [pw, setPw] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  if (error) return <Err msg={error} />; if (!data) return <Spinner />;
  const s = data.settings; const set = async (key: string, value: any) => { const { error } = await supa().from('app_settings').upsert({ key, value }); if (error) setErr(error.message); else reload(); };
  const Toggle = ({ k, def, label, help }: { k: string; def: boolean; label: string; help: string }) => <label className="flex items-start gap-3 py-3 border-b border-[var(--line)] last:border-0 cursor-pointer"><input type="checkbox" className="mt-1" checked={s[k] ?? def} onChange={e => set(k, e.target.checked)} /><span><span className="font-semibold text-sm block">{label}</span><span className="text-xs muted">{help}</span></span></label>;
  const changePw = async () => { setErr(''); setMsg(''); if (pw.length < 10) return setErr('Use at least 10 characters for a teacher password.'); const { error } = await supa().auth.updateUser({ password: pw }); if (error) return setErr(error.message); setMsg('Password changed.'); setPw(''); };
  return <div className="max-w-3xl"><PageTitle title="Settings" /><Err msg={err} />
    <div className="card p-5"><div className="font-bold mb-1">Assessment</div>
      <Toggle k="ai_enabled" def={true} label="AI-assisted assessment of writing and speaking" help="Uses Vercel AI Gateway (billed to your Vercel account per use). Results are never shown to students until you approve them in the Assessment Centre. When off, responses are saved and marked “Pending teacher review”." />
      <Toggle k="browser_voice_fallback" def={true} label="Allow device voice if recorded audio is unavailable" help="If a listening clip cannot be generated, the student's browser reads the sentence aloud instead. Turn off for stricter test security." />
      <div className="py-3"><label className="font-semibold text-sm block">Readiness benchmark (%)</label><span className="text-xs muted block mb-2">The C1-level practice average you treat as “on track for the target”. Shown on progress pages as an internal benchmark, never as a DET score.</span><input type="number" min={50} max={100} className="input !w-28" defaultValue={s.benchmark ?? 85} onBlur={e => set('benchmark', Math.max(50, Math.min(100, Number(e.target.value) || 85)))} /></div></div>
    <div className="card p-5 mt-4"><div className="font-bold mb-2">Change your password</div><div className="flex gap-2 max-w-md"><input type="password" className="input" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password" autoComplete="new-password" /><button className="btn btn-primary whitespace-nowrap" onClick={changePw}>Save</button></div>{msg && <p className="text-sm text-emerald-brand mt-2">{msg}</p>}</div>
    <div className="card p-5 mt-4 text-sm"><div className="font-bold mb-1">Data protection</div><ul className="list-disc pl-5 muted space-y-1"><li>Students sign in with a username only; no student email address is collected.</li><li>Database rules prevent a student from reading any other student’s profile, answers, recordings or results.</li><li>Answer keys, model answers and unreleased feedback are readable by teacher accounts only.</li><li>Recordings are held in a private storage area and played through short-lived links.</li><li>To delete a student’s data permanently, archive the account and contact the site administrator, or remove the user in the Supabase dashboard.</li></ul></div>
    <Disclaimer className="mt-5" /></div>;
}
