'use client';
import { useEffect, useRef, useState } from 'react';
import { Play, Mic, Square, Volume2, Maximize2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { supa, mediaUrl } from '@/lib/supa';
import { Modal } from './ui';

export function Photo({ id, tall }: { id: string; tall?: boolean }) {
  const [zoom, setZoom] = useState(false); const src = mediaUrl(`photos/${id}.jpg`);
  return <><button type="button" onClick={() => setZoom(true)} className="relative group block mx-auto rounded-xl overflow-hidden border border-[var(--line)] bg-black/5" aria-label="Enlarge photograph">
    <img src={src} alt="Photograph for this task" className={`${tall ? 'max-h-[62vh]' : 'max-h-[46vh]'} w-auto object-contain`} /><span className="absolute bottom-2 right-2 bg-black/60 text-white rounded-lg p-1.5 opacity-80 group-hover:opacity-100"><Maximize2 size={14} /></span></button>
    <Modal open={zoom} onClose={() => setZoom(false)} title="Photograph" wide><img src={src} alt="Enlarged photograph" className="mx-auto max-h-[80vh] w-auto object-contain rounded-lg" /></Modal></>;
}

// Plays a listening clip. Falls back to the browser's voice only if the neural audio cannot be generated.
export function Clip({ id, maxPlays, auto, onEnded, compact }: { id: string; maxPlays?: number; auto?: boolean; onEnded?: () => void; compact?: boolean }) {
  const [plays, setPlays] = useState(0); const [playing, setPlaying] = useState(false); const [loading, setLoading] = useState(false); const [note, setNote] = useState(''); const el = useRef<HTMLAudioElement | null>(null); const started = useRef(false);
  const left = maxPlays ? maxPlays - plays : Infinity;
  const end = () => { setPlaying(false); onEnded?.(); };
  const play = async () => {
    if (playing || left <= 0) return; setLoading(true); setNote('');
    try { const a = new Audio(`/api/audio?id=${encodeURIComponent(id)}`); el.current = a; a.onended = end; await new Promise<void>((res, rej) => { a.oncanplaythrough = () => res(); a.onerror = () => rej(new Error('audio')); a.load(); }); setLoading(false); setPlaying(true); setPlays(p => p + 1); await a.play(); }
    catch { try { const r = await fetch(`/api/audio?id=${encodeURIComponent(id)}`); const j = await r.json(); if (!j.text || !('speechSynthesis' in window)) throw new Error(); const u = new SpeechSynthesisUtterance(j.text); u.lang = 'en-US'; u.rate = 0.95; u.onend = end; setLoading(false); setPlaying(true); setPlays(p => p + 1); setNote('Using your device voice (recorded audio unavailable).'); speechSynthesis.speak(u); } catch { setLoading(false); setNote('Audio is unavailable right now. Check your connection and try again, or tell your teacher.'); } }
  };
  useEffect(() => { started.current = false; setPlays(0); setPlaying(false); setNote(''); return () => { el.current?.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }; }, [id]);
  useEffect(() => { if (auto && !started.current) { started.current = true; const t = setTimeout(play, 400); return () => clearTimeout(t); } }, [id, auto]);
  return <div className={`flex flex-col items-center gap-2 ${compact ? '' : 'py-2'}`}>
    <button type="button" onClick={play} disabled={playing || loading || left <= 0} className={`rounded-full grid place-items-center text-white transition ${compact ? 'w-12 h-12' : 'w-20 h-20'} ${playing ? 'bg-teal-brand animate-pulse' : 'bg-navy dark:bg-teal-brand'} disabled:opacity-50`} aria-label="Play recording">{playing ? <Volume2 size={compact ? 20 : 30} /> : <Play size={compact ? 20 : 30} />}</button>
    <div className="text-xs muted" aria-live="polite">{loading ? 'Loading audio…' : playing ? 'Playing…' : maxPlays ? (left > 0 ? `${left} play${left === 1 ? '' : 's'} remaining` : 'No plays remaining') : 'Play as often as you need'}</div>
    {note && <div className="text-xs text-amber-600 flex items-center gap-1"><AlertTriangle size={12} />{note}</div>}</div>;
}

const pickMime = () => ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || '';
export async function uploadRecording(blob: Blob, uid: string, attempt: string, name: string) {
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm'; const path = `${uid}/${attempt}/${name}-${Date.now()}.${ext}`;
  const { error } = await supa().storage.from('recordings').upload(path, blob, { contentType: blob.type || 'audio/webm' }); if (error) throw error; return path;
}
// Records speech. `armed` starts automatically (timed mode, after preparation). Calls onDone with the blob when stopped.
export function Recorder({ armed, stopSignal, onDone, onState }: { armed: boolean; stopSignal: number; onDone: (b: Blob) => void; onState?: (s: 'idle' | 'recording' | 'done' | 'error') => void }) {
  const [state, setState] = useState<'idle' | 'recording' | 'done' | 'error'>('idle'); const [err, setErr] = useState(''); const [level, setLevel] = useState(0); const [url, setUrl] = useState('');
  const rec = useRef<MediaRecorder | null>(null); const stream = useRef<MediaStream | null>(null); const raf = useRef(0);
  const set = (s: typeof state) => { setState(s); onState?.(s); };
  const start = async () => {
    if (state === 'recording') return; setErr('');
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); stream.current = st; const mime = pickMime(); const r = new MediaRecorder(st, mime ? { mimeType: mime } : undefined); const chunks: Blob[] = [];
      r.ondataavailable = e => e.data.size && chunks.push(e.data); r.onstop = () => { const b = new Blob(chunks, { type: r.mimeType || 'audio/webm' }); st.getTracks().forEach(t => t.stop()); cancelAnimationFrame(raf.current); setUrl(URL.createObjectURL(b)); set('done'); onDone(b); };
      const ctx = new AudioContext(); const an = ctx.createAnalyser(); ctx.createMediaStreamSource(st).connect(an); const buf = new Uint8Array(an.fftSize); const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); setLevel(Math.min(100, m * 2)); raf.current = requestAnimationFrame(tick); }; tick();
      r.start(); rec.current = r; set('recording'); }
    catch (e: any) { setErr(e?.name === 'NotAllowedError' ? 'Microphone access was blocked. Allow the microphone in your browser settings and try again.' : 'No microphone was found. Please connect one and try again.'); set('error'); }
  };
  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop(); };
  useEffect(() => { if (armed && state === 'idle') start(); }, [armed]);
  useEffect(() => { if (stopSignal) stop(); }, [stopSignal]);
  useEffect(() => () => { stream.current?.getTracks().forEach(t => t.stop()); cancelAnimationFrame(raf.current); }, []);
  return <div className="flex flex-col items-center gap-3">
    {state === 'recording' ? <button type="button" onClick={stop} className="w-20 h-20 rounded-full bg-red-600 text-white grid place-items-center animate-pulse" aria-label="Stop recording"><Square size={28} /></button>
      : state === 'done' ? <div className="w-20 h-20 rounded-full bg-emerald-brand text-white grid place-items-center"><CheckCircle2 size={32} /></div>
      : <button type="button" onClick={start} className="w-20 h-20 rounded-full bg-navy dark:bg-teal-brand text-white grid place-items-center" aria-label="Start recording"><Mic size={30} /></button>}
    {state === 'recording' && <div className="w-48 h-2 rounded-full bg-[var(--line)] overflow-hidden"><div className="h-full bg-emerald-brand" style={{ width: `${level}%` }} /></div>}
    <div className="text-sm muted" aria-live="polite">{state === 'recording' ? 'Recording… press the square to finish early.' : state === 'done' ? 'Recording saved.' : state === 'error' ? '' : 'Press the microphone to start recording.'}</div>
    {err && <div className="text-sm text-red-600 text-center max-w-sm">{err}</div>}
    {state === 'done' && url && <audio controls src={url} className="h-9" />}
  </div>;
}
export function Playback({ path }: { path: string }) {
  const [url, setUrl] = useState(''); const [err, setErr] = useState(false);
  useEffect(() => { let on = true; if (path) supa().storage.from('recordings').createSignedUrl(path, 3600).then(({ data, error }) => { if (!on) return; if (error || !data) setErr(true); else setUrl(data.signedUrl); }); return () => { on = false; }; }, [path]);
  if (!path) return <span className="muted text-sm">No recording was submitted.</span>;
  if (err) return <span className="text-sm text-red-600">Recording could not be loaded.</span>;
  return url ? <audio controls src={url} className="w-full max-w-md h-10" /> : <span className="muted text-sm">Loading recording…</span>;
}
