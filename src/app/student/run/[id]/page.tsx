'use client';
import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Maximize, Minimize, ChevronRight, Lightbulb, Mic, CheckCircle2, CloudOff, Cloud } from 'lucide-react';
import { supa, api } from '@/lib/supa';
import { TYPES, type SetType } from '@/lib/spec';
import { buildSteps, words, type Step } from '@/lib/steps';
import { useMe } from '@/components/Shell';
import { Spinner, Err, Modal, Disclaimer } from '@/components/ui';
import { Photo, Clip, Recorder, uploadRecording } from '@/components/media';

type S = Step & { si: number; type: SetType; first: boolean };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export default function Run({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const { profile } = useMe(); const router = useRouter();
  const [attempt, setAttempt] = useState<any>(null); const [sets, setSets] = useState<any[]>([]); const [title, setTitle] = useState(''); const [err, setErr] = useState('');
  const [answers, setAnswers] = useState<Record<string, any>>({}); const [pos, setPos] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'mic' | 'prep' | 'listen' | 'main'>('intro'); const [left, setLeft] = useState<number | null>(null);
  const [stopSig, setStopSig] = useState(0); const [recState, setRecState] = useState('idle'); const [busy, setBusy] = useState(false); const [confirm, setConfirm] = useState(false); const [full, setFull] = useState(false); const [saved, setSaved] = useState<'ok' | 'pending' | 'offline'>('ok'); const [help, setHelp] = useState(false); const [submitErr, setSubmitErr] = useState('');
  const ansRef = useRef(answers); ansRef.current = answers; const posRef = useRef(0); posRef.current = pos; const deadlines = useRef<Record<string, number>>({}); const t0 = useRef(Date.now()); const baseTime = useRef(0); const dirty = useRef(false); const micOk = useRef(false); const advancing = useRef(false); const pendingBlob = useRef<Record<string, Blob>>({});

  useEffect(() => { (async () => {
    const { data: at } = await supa().from('attempts').select('*').eq('id', id).single();
    if (!at) return setErr('This attempt could not be found.');
    if (at.status !== 'in_progress') return router.replace(`/student/attempt/${id}`);
    let ids: string[] = [at.set_id]; let name = '';
    if (at.mock_id) { const { data: m } = await supa().from('mock_exams').select('*').eq('id', at.mock_id).single(); if (!m) return setErr('Mock examination not found.'); ids = m.sections; name = m.title; }
    const { data: qs } = await supa().from('question_sets').select('id,type,title,level,content').in('id', ids);
    if (!qs || qs.length !== ids.length) return setErr('Some of the questions for this activity are unavailable.');
    const ordered = ids.map(i => qs.find(q => q.id === i)); let a = at.answers || {};
    try { const loc = JSON.parse(localStorage.getItem(`epa:${id}`) || 'null'); if (loc && (loc._pos || 0) >= (a._pos || 0)) a = loc; } catch {}
    baseTime.current = at.time_spent || 0; setAnswers(a); setPos(a._pos || 0); setSets(ordered); setTitle(name || ordered[0]!.title); setAttempt(at);
  })(); }, [id]);

  const timed = attempt && (attempt.mode === 'timed' || attempt.mode === 'mock');
  const steps: S[] = useMemo(() => sets.flatMap((set, si) => buildSteps(set.type, set.content).map((st, k) => ({ ...st, si, type: set.type as SetType, first: k === 0 }))), [sets]);
  const step = steps[pos]; const spec = step && TYPES[step.type];
  const val = step ? answers[step.si]?.[step.key] : undefined;
  const elapsed = () => baseTime.current + Math.round((Date.now() - t0.current) / 1000);

  const persist = useCallback((a: Record<string, any>) => { try { localStorage.setItem(`epa:${id}`, JSON.stringify(a)); } catch {} dirty.current = true; setSaved('pending'); }, [id]);
  const setVal = useCallback((v: any, s?: S) => { const st = s || steps[posRef.current]; setAnswers(prev => { const next = { ...prev, [st.si]: { ...(prev[st.si] || {}), [st.key]: v } }; persist(next); return next; }); }, [steps, persist]);
  const sync = useCallback(async () => { if (!dirty.current) return; dirty.current = false; try { await api('/api/attempt', { action: 'save', id, answers: ansRef.current, time_spent: elapsed() }); setSaved('ok'); } catch { dirty.current = true; setSaved('offline'); } }, [id]);
  useEffect(() => { const t = setInterval(sync, 15000); const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); }; window.addEventListener('beforeunload', warn); window.addEventListener('online', sync); return () => { clearInterval(t); window.removeEventListener('beforeunload', warn); window.removeEventListener('online', sync); }; }, [sync]);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);

  const submit = useCallback(async () => {
    setBusy(true); setSubmitErr(''); setConfirm(false);
    try {
      for (const [k, blob] of Object.entries(pendingBlob.current)) { const [si, key] = k.split(':'); const path = await uploadRecording(blob, profile.id, id, `${si}-${key}`); ansRef.current = { ...ansRef.current, [si]: { ...(ansRef.current[si] || {}), [key]: path } }; delete pendingBlob.current[k]; }
      await api('/api/attempt', { action: 'submit', id, answers: ansRef.current, time_spent: elapsed() });
      localStorage.removeItem(`epa:${id}`); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); router.replace(`/student/attempt/${id}`);
    } catch (e: any) { if (/already been submitted/.test(e.message)) return router.replace(`/student/attempt/${id}`); setSubmitErr(`${e.message} Your answers are saved on this device. Check your connection and press “Try again”.`); setBusy(false); }
  }, [id, profile.id, router]);

  const goto = useCallback((n: number) => {
    advancing.current = false; setStopSig(0); setRecState('idle'); setLeft(null); setHelp(false);
    if (n >= steps.length) { setPos(steps.length - 1); return timed ? void submit() : setConfirm(true); }
    setAnswers(prev => { const next = { ...prev, _pos: n }; persist(next); return next; }); setPos(n);
    const s = steps[n]; setPhase(s.first ? 'intro' : enter(s)); sync();
  }, [steps, timed, submit, persist, sync]);
  function enter(s: S): 'mic' | 'prep' | 'listen' | 'main' { if (s.kind === 'speak' && !micOk.current) return 'mic'; if (timed && s.prep) return 'prep'; if (s.kind === 'speak' && s.data.audio) return 'listen'; return 'main'; }
  const next = useCallback(() => { const p = posRef.current; goto(p + 1); }, [goto]);
  const skipGroup = useCallback(() => { const p = posRef.current; const s = steps[p]; let n = p + 1; while (n < steps.length && steps[n].si === s.si && steps[n].group === s.group) n++; goto(n); }, [steps, goto]);

  // Timers
  useEffect(() => {
    if (!step || !timed) return setLeft(null);
    let end: number | null = null;
    if (phase === 'prep') end = Date.now() + step.prep! * 1000;
    else if (phase === 'main') { if (step.group) { const k = `${step.si}:${step.group}`; end = deadlines.current[k] ||= Date.now() + step.groupLimit! * 1000; } else if (step.limit) end = Date.now() + step.limit * 1000; }
    if (!end) return setLeft(null);
    const tick = () => { const l = Math.ceil((end! - Date.now()) / 1000); setLeft(l); if (l <= 0 && !advancing.current) { advancing.current = true; clearInterval(t); if (phase === 'prep') { advancing.current = false; setPhase(step.kind === 'speak' && step.data.audio ? 'listen' : 'main'); } else if (step.kind === 'speak') finishSpeak(true); else if (step.group) skipGroup(); else next(); } };
    tick(); const t = setInterval(tick, 250); return () => clearInterval(t);
  }, [pos, phase, timed, step?.key]);

  const finishSpeak = (auto?: boolean) => { if (recState === 'recording') setStopSig(x => x + 1); else if (auto || recState === 'done' || recState === 'error') next(); };
  const onRecorded = async (blob: Blob) => { const s = steps[posRef.current]; const k = `${s.si}:${s.key}`; try { const path = await uploadRecording(blob, profile.id, id, `${s.si}-${s.key}`); setVal(path, s); } catch { pendingBlob.current[k] = blob; setSaved('offline'); } if (timed) next(); };

  if (err) return <div className="p-8 max-w-xl mx-auto"><Err msg={err} /><button className="btn btn-ghost mt-4" onClick={() => router.push('/student/practice')}>Back to Practice Tests</button></div>;
  if (!attempt || !step) return <div className="min-h-screen grid place-items-center"><Spinner label="Preparing your test…" /></div>;
  const secSteps = steps.filter(s => s.si === step.si); const secIdx = secSteps.indexOf(step); const low = left != null && left <= 5;
  const canNext = phase === 'main' && step.kind !== 'yn';

  return <div className="min-h-screen flex flex-col bg-[var(--bg)]">
    <header className="h-14 px-4 flex items-center gap-3 border-b border-[var(--line)] bg-[var(--card)]">
      <div className="min-w-0 flex-1"><div className="text-sm font-bold truncate">{title}</div><div className="text-[11px] muted truncate">{attempt.mode === 'mock' ? `Mock examination · Section ${step.si + 1} of ${sets.length}: ${spec.label}` : `${spec.label} · ${timed ? 'Timed Mode' : 'Practice Mode (untimed)'}`}</div></div>
      <span className="hidden sm:flex items-center gap-1 text-[11px] muted" title="Autosave status">{saved === 'ok' ? <><Cloud size={13} /> Saved</> : saved === 'pending' ? <><Cloud size={13} /> Saving…</> : <><CloudOff size={13} className="text-amber-600" /> Saved on this device</>}</span>
      {left != null && <div className={`flex items-center gap-1.5 font-mono font-bold px-3 py-1 rounded-lg ${low ? 'bg-red-600 text-white' : 'bg-[var(--bg)]'}`} role="timer" aria-live={low ? 'assertive' : 'off'}><Clock size={15} />{mmss(left)}{phase === 'prep' && <span className="text-[10px] font-sans font-semibold ml-1">PREPARE</span>}</div>}
      <button className="btn btn-ghost !p-2" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))} aria-label="Toggle full screen">{full ? <Minimize size={16} /> : <Maximize size={16} />}</button>
    </header>
    <div className="h-1.5 bg-[var(--line)]"><div className="h-full bg-teal-brand transition-all" style={{ width: `${((pos + (phase === 'intro' ? 0 : 0.5)) / steps.length) * 100}%` }} /></div>

    <main className="flex-1 flex items-start justify-center p-4 md:p-8">
      <div className="w-full max-w-3xl">
        {phase === 'intro' ? <div className="card p-6 md:p-8 fade">
          <div className="text-xs font-semibold text-teal-brand uppercase tracking-wide">{attempt.mode === 'mock' ? `Section ${step.si + 1} of ${sets.length}` : sets[step.si].level}</div>
          <h1 className="text-2xl font-extrabold mt-1">{spec.label}</h1><p className="muted text-sm">{sets[step.si].title}</p>
          <h2 className="font-semibold mt-5 mb-1">Instructions</h2><p className="text-sm leading-relaxed">{spec.instructions}</p>
          <h2 className="font-semibold mt-4 mb-1">Example</h2><p className="text-sm leading-relaxed rounded-xl bg-[var(--bg)] p-3">{spec.example}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-[var(--bg)] px-3 py-1">{timed ? `⏱ ${spec.timing}` : '⏱ No time limit in Practice Mode'}</span><span className="rounded-full bg-[var(--bg)] px-3 py-1">{secSteps.length} {secSteps.length === 1 ? 'task' : 'tasks'}</span><span className="rounded-full bg-[var(--bg)] px-3 py-1">You cannot go back to a previous question</span></div>
          {attempt.mode === 'mock' && <p className="text-xs muted mt-3">Answers and explanations are hidden until the whole examination is complete.</p>}
          <button className="btn btn-green mt-6" onClick={() => setPhase(enter(step))}>Start <ChevronRight size={16} /></button>
          {pos === 0 && <Disclaimer className="mt-6" />}
        </div>
        : phase === 'mic' ? <MicCheck onOk={() => { micOk.current = true; setPhase(enter(step)); }} />
        : <div className="card p-5 md:p-8 fade" key={pos}>
          <div className="flex items-center justify-between mb-4"><div className="text-sm font-semibold">{step.label}</div><div className="text-xs muted">{secIdx + 1} / {secSteps.length}</div></div>
          <Body step={step} val={val} setVal={setVal} phase={phase} timed={!!timed} next={next} setPhase={setPhase} stopSig={stopSig} onRecorded={onRecorded} setRecState={setRecState} recState={recState} />
          {!timed && <div className="mt-5"><button className="text-sm text-teal-brand font-semibold inline-flex items-center gap-1" onClick={() => setHelp(!help)}><Lightbulb size={15} />{help ? 'Hide learning support' : 'Show learning support'}</button>{help && <ul className="mt-2 text-sm space-y-1 list-disc pl-5 muted">{spec.strategies.map(s => <li key={s}>{s}</li>)}</ul>}</div>}
          <div className="mt-6 flex items-center justify-between gap-3">
            <div className="text-xs muted">{timed && step.group ? 'One timer covers this whole part.' : ''}</div>
            {canNext && (step.kind === 'speak' ? <button className="btn btn-primary" disabled={recState === 'idle' && !val} onClick={() => finishSpeak()}>{recState === 'recording' ? 'Finish recording' : pos === steps.length - 1 ? 'Finish' : 'Next'} <ChevronRight size={16} /></button>
              : <button className="btn btn-primary" onClick={next}>{pos === steps.length - 1 ? 'Finish' : 'Next'} <ChevronRight size={16} /></button>)}
            {phase === 'prep' && <button className="btn btn-ghost" onClick={() => setPhase(step.kind === 'speak' && step.data.audio ? 'listen' : 'main')}>I’m ready — start now</button>}
          </div>
        </div>}
        {submitErr && <div className="mt-4"><Err msg={submitErr} /><button className="btn btn-primary mt-2" onClick={submit}>Try again</button></div>}
      </div>
    </main>
    <Modal open={confirm} onClose={() => setConfirm(false)} title="Submit your answers?"><p className="text-sm muted">You have reached the end. Once you submit, your answers cannot be changed and your results will be calculated.</p><div className="flex justify-end gap-2 mt-5"><button className="btn btn-ghost" onClick={() => setConfirm(false)}>Not yet</button><button className="btn btn-green" onClick={submit}>Submit</button></div></Modal>
    {busy && <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center"><div className="card p-6"><Spinner label="Submitting and marking your answers…" /></div></div>}
  </div>;
}

function MicCheck({ onOk }: { onOk: () => void }) {
  const [done, setDone] = useState(false);
  return <div className="card p-6 md:p-8 fade text-center"><Mic className="mx-auto text-teal-brand" size={36} /><h1 className="text-xl font-extrabold mt-2">Microphone check</h1><p className="muted text-sm mt-1 max-w-md mx-auto">Record a few words, for example “Testing, one, two, three”, then stop and listen. If you can hear yourself clearly, continue.</p>
    <div className="mt-6"><Recorder armed={false} stopSignal={0} onDone={() => setDone(true)} /></div>
    <div className="mt-6 flex justify-center gap-2"><button className="btn btn-green" disabled={!done} onClick={onOk}><CheckCircle2 size={16} /> My microphone works</button></div>
    <p className="text-xs muted mt-4">Tip: use headphones with a microphone in a quiet room. Your recordings are stored securely and only you and your teacher can listen to them.</p></div>;
}

function Body({ step, val, setVal, phase, timed, next, setPhase, stopSig, onRecorded, setRecState, recState }: { step: S; val: any; setVal: (v: any) => void; phase: string; timed: boolean; next: () => void; setPhase: (p: any) => void; stopSig: number; onRecorded: (b: Blob) => void; setRecState: (s: string) => void; recState: string }) {
  const d = step.data; const auto = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  useEffect(() => { auto.current?.focus(); }, [step.key, phase]);
  const noPaste = { onPaste: (e: any) => e.preventDefault(), spellCheck: false, autoComplete: 'off', autoCorrect: 'off', autoCapitalize: 'off' } as const;
  switch (step.kind) {
    case 'yn': return <div className="text-center py-6"><p className="muted text-sm">Is this a real English word?</p><div className="text-4xl md:text-5xl font-extrabold my-8 tracking-tight">{d.word}</div><div className="flex justify-center gap-4"><button className="btn btn-green !px-10 !py-3 !text-base" onClick={() => { setVal(true); next(); }}>Yes</button><button className="btn btn-ghost !px-10 !py-3 !text-base" onClick={() => { setVal(false); next(); }}>No</button></div></div>;
    case 'gap': return <div><p className="muted text-sm mb-4">Type the missing letters to complete the word.</p><p className="text-lg md:text-xl leading-loose">{d.before}<strong>{d.shown}</strong><input ref={auto as any} {...noPaste} value={val || ''} maxLength={d.len} onChange={e => setVal(e.target.value.replace(/[^a-zA-Z’'-]/g, ''))} onKeyDown={e => e.key === 'Enter' && next()} className="mx-0.5 border-b-2 border-teal-brand bg-teal-500/10 rounded-t px-1 font-mono tracking-[0.3em] outline-none" style={{ width: `${d.len * 1.05 + 0.8}em` }} aria-label={`Missing ${d.len} letters`} />{d.after}</p><p className="text-xs muted mt-3">{d.len} letter{d.len === 1 ? '' : 's'} missing</p></div>;
    case 'ctest': { let g = -1; const arr: string[] = val || []; return <div><h2 className="font-bold mb-3">{d.title}</h2><p className="text-base md:text-lg leading-[2.4]">{d.segs.map((s: any, i: number) => { if (typeof s === 'string') return <span key={i}>{s}</span>; const gi = ++g; return <span key={i} className="whitespace-nowrap"><strong>{s.shown}</strong><input {...noPaste} value={arr[gi] || ''} maxLength={s.len} onChange={e => { const n = [...arr]; n[gi] = e.target.value.replace(/[^a-zA-Z’'-]/g, ''); setVal(n); if (n[gi].length === s.len) (e.target.parentElement?.parentElement?.querySelectorAll('input')[gi + 1] as HTMLInputElement | undefined)?.focus(); }} className="border-b-2 border-teal-brand bg-teal-500/10 rounded-t px-0.5 font-mono tracking-[0.2em] outline-none text-[0.95em]" style={{ width: `${s.len * 0.95 + 0.6}em` }} aria-label={`Gap ${gi + 1}, ${s.len} letters`} /></span>; })}</p></div>; }
    case 'dictation': return <div><p className="muted text-sm text-center">Type the sentence exactly as you hear it.</p><Clip id={d.audio} maxPlays={timed ? d.plays : undefined} auto /><textarea ref={auto as any} {...noPaste} className="input mt-3 min-h-28 text-lg" value={val || ''} onChange={e => setVal(e.target.value)} placeholder="Type what you hear…" aria-label="Your transcription" /></div>;
    case 'dropdowns': { let g = -1; const arr: number[] = val || []; return <div><p className="muted text-sm mb-3">Select the best option for each blank.</p><p className="text-base md:text-lg leading-[2.3]">{d.segs.map((s: any, i: number) => { if (typeof s === 'string') return <span key={i}>{s}</span>; const gi = ++g; return <select key={i} value={arr[gi] ?? ''} onChange={e => { const n = [...arr]; n[gi] = Number(e.target.value); setVal(n); }} className="mx-1 border border-teal-brand rounded-lg px-1.5 py-0.5 bg-[var(--card)] text-[0.95em]" aria-label={`Blank ${gi + 1}`}><option value="" disabled>Select…</option>{s.options.map((o: string, k: number) => <option key={k} value={k}>{o}</option>)}</select>; })}</p></div>; }
    case 'highlight': return <div><Scenario text={d.scenario} /><p className="font-semibold mb-1">{d.question}</p><p className="muted text-sm mb-3">Click the sentence in the passage that answers the question.</p><Passage d={d} pick={val} onPick={setVal} /></div>;
    case 'choice': return <div><Scenario text={d.scenario} />{d.audio && <Clip id={d.audio} maxPlays={timed ? d.plays : undefined} auto />}{d.passage ? <div className="rounded-xl bg-[var(--bg)] p-4 text-[15px] leading-relaxed mb-4 space-y-3">{d.passage.map((p: string, i: number) => <p key={i}>{p}</p>)}</div> : d.sentences ? <div className="mb-4"><Passage d={d} /></div> : null}
      <p className="font-semibold mb-2">{d.question}</p><div className="space-y-2" role="radiogroup">{d.options.map((o: string, i: number) => <button key={i} role="radio" aria-checked={val === i} onClick={() => setVal(i)} className={`w-full text-left rounded-xl border px-4 py-3 text-[15px] transition ${val === i ? 'border-teal-brand bg-teal-500/10 font-semibold' : 'border-[var(--line)] hover:border-teal-brand'}`}>{o}</button>)}</div></div>;
    case 'complete': { const [a, b] = d.sentence.split('___'); return <div><Scenario text={d.scenario} /><p className="muted text-sm text-center">Listen, then complete the sentence.</p><Clip id={d.audio} maxPlays={timed ? d.plays : undefined} auto /><p className="text-lg mt-4 text-center leading-loose">{a}<input ref={auto as any} {...noPaste} value={val || ''} onChange={e => setVal(e.target.value)} onKeyDown={e => e.key === 'Enter' && next()} className="mx-1 w-40 border-b-2 border-teal-brand bg-teal-500/10 rounded-t px-2 outline-none" aria-label="Missing word" />{b}</p></div>; }
    case 'write': return phase === 'prep' ? <div className="text-center py-6"><p className="muted text-sm">Read the question and plan your answer. Writing begins when the preparation time ends.</p><p className="text-lg font-semibold mt-4">{d.prompt}</p></div>
      : <div><Scenario text={d.scenario} />{d.photo && <div className="mb-4"><Photo id={d.photo} /></div>}{d.context && <p className="text-sm muted mb-2">You wrote about: “{d.context}”</p>}<p className="font-semibold mb-2">{d.prompt}</p><textarea ref={auto as any} {...noPaste} className="input min-h-44 text-base leading-relaxed" value={val || ''} onChange={e => setVal(e.target.value)} placeholder="Write your answer here…" aria-label="Your answer" /><div className="flex justify-between text-xs muted mt-1"><span>{words(val)} words</span><span>Aim for at least {d.min} words</span></div></div>;
    case 'speak': return <div className="text-center">
      {d.photo && <div className="mb-4"><Photo id={d.photo} /></div>}
      {d.hidden ? <p className="font-semibold">{d.prompt}</p> : <><p className="font-semibold text-lg">{d.prompt}</p>{d.bullets && <ul className="text-left inline-block mt-3 text-[15px] space-y-1 list-disc pl-5">{d.bullets.map((b: string) => <li key={b}>{b}</li>)}</ul>}</>}
      {phase === 'prep' && <p className="muted text-sm mt-5">Prepare your answer. Recording starts automatically when the preparation time ends.</p>}
      {d.audio && (phase === 'listen' || (!timed && phase === 'main')) && <div className="mt-4"><Clip id={d.audio} maxPlays={timed ? 1 : undefined} auto={phase === 'listen'} onEnded={() => phase === 'listen' && setPhase('main')} /></div>}
      {phase === 'main' && <div className="mt-5"><Recorder key={step.key + step.si} armed={timed} stopSignal={stopSig} onDone={onRecorded} onState={setRecState} />{!timed && val && recState !== 'recording' && <p className="text-xs text-emerald-brand mt-2">Your recording is saved. Record again to replace it, or press Next.</p>}</div>}
    </div>;
  }
}
const Scenario = ({ text }: { text?: string }) => (text ? <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-2.5 text-sm mb-4"><span className="font-semibold">Scenario: </span>{text}</div> : null);
function Passage({ d, pick, onPick }: { d: any; pick?: number; onPick?: (i: number) => void }) {
  const para = (from: number, to: number) => <p>{d.sentences.slice(from, to).map((s: string, k: number) => { const i = from + k; return onPick ? <span key={i} role="button" tabIndex={0} onClick={() => onPick(i)} onKeyDown={e => e.key === 'Enter' && onPick(i)} className={`cursor-pointer rounded px-0.5 transition ${pick === i ? 'bg-yellow-300 text-black' : 'hover:bg-teal-500/15'}`}>{s} </span> : <span key={i}>{s} </span>; })}</p>;
  return <div className="rounded-xl bg-[var(--bg)] p-4 text-[15px] leading-relaxed space-y-3">{para(0, d.split)}{para(d.split, d.sentences.length)}</div>;
}
