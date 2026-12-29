'use client';
import { CheckCircle2, XCircle, Clock3 } from 'lucide-react';
import { TYPES, WRITING_CRITERIA, SPEAKING_CRITERIA, type SetType } from '@/lib/spec';
import { Pill, Ring, Tag } from './ui';
import { Photo, Playback } from './media';

// Renders one marked section. `ai`/`teacher` are feedback objects keyed by productive item key.
export function SectionView({ s, ai, teacher, released, rubric }: { s: any; ai?: any; teacher?: any; released: boolean; rubric?: number | null }) {
  const spec = TYPES[s.type as SetType]; const wrong = (s.items || []).filter((i: any) => i.ok === false);
  return <div className="card p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-semibold text-teal-brand uppercase">{spec.label}</div><h3 className="font-bold text-lg">{s.title}</h3></div>
      <div className="flex items-center gap-3">{s.max > 0 && <div className="text-right text-sm"><div className="font-bold">{s.raw} / {s.max}</div><div className="muted text-xs">raw score</div></div>}{s.max > 0 && <Ring value={s.percent} size={64} />}{s.productive?.length > 0 && (rubric != null ? <Pill value={rubric} /> : <Tag tone="amber"><Clock3 size={11} className="inline -mt-0.5" /> Pending teacher review</Tag>)}</div></div>
    {s.items?.length > 0 && <div className="mt-4 overflow-x-auto"><table className="tbl"><thead><tr><th></th><th>Question</th><th>Your answer</th><th>Correct answer</th></tr></thead><tbody>{s.items.map((i: any, k: number) => <tr key={k}><td>{i.ok ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-red-600" />}</td><td className="font-medium">{i.label}</td><td className={i.ok ? '' : 'text-red-600'}>{i.given}</td><td>{i.expected}{i.note && released && <div className="text-xs muted mt-0.5">{i.note}</div>}</td></tr>)}</tbody></table></div>}
    {!released && <p className="text-xs muted mt-3">Your teacher has not released the answer key for this assignment yet.</p>}
    {released && s.passage && <details className="mt-3"><summary className="text-sm font-semibold cursor-pointer">Complete text</summary><p className="text-sm whitespace-pre-line mt-2 rounded-xl bg-[var(--bg)] p-3">{s.passage}</p></details>}
    {released && s.transcript && <details className="mt-3" open={s.type === 'interactive_speaking'}><summary className="text-sm font-semibold cursor-pointer">Transcript</summary><p className="text-sm whitespace-pre-line mt-2 rounded-xl bg-[var(--bg)] p-3">{s.transcript}</p></details>}
    {(s.productive || []).map((p: any) => { const a = ai?.[p.key], t = teacher?.[p.key]; return <div key={p.key} className="mt-4 rounded-xl border border-[var(--line)] p-4">
      <div className="text-sm font-semibold">{p.prompt}</div>{p.photo && <div className="mt-3"><Photo id={p.photo} /></div>}
      <div className="mt-3"><div className="label">Your response</div>{p.kind === 'speak' ? <Playback path={p.path} /> : <p className="text-sm whitespace-pre-line rounded-lg bg-[var(--bg)] p-3">{p.text || <span className="muted">(no answer)</span>}</p>}</div>
      {a?.transcript && <div className="mt-3"><div className="label">Transcript of your recording (automatic, may contain errors)</div><p className="text-sm rounded-lg bg-[var(--bg)] p-3">{a.transcript}</p></div>}
      {t && <Rubric title="Teacher’s assessment" kind={p.kind} scores={t.scores} comment={t.comment} />}
      {a && !a.empty && <AiBlock a={a} hasTeacher={!!t} />}
      {a?.empty && <p className="text-sm muted mt-3">{a.summary}</p>}
      {released && p.model && <details className="mt-3"><summary className="text-sm font-semibold cursor-pointer">Sample C1-level response</summary><p className="text-sm mt-2 rounded-lg bg-emerald-500/10 p-3 leading-relaxed">{p.model}</p></details>}
      {released && p.vocab?.length > 0 && <div className="mt-3 text-sm"><span className="label inline">Suggested vocabulary: </span>{p.vocab.join(' · ')}</div>}
      {released && p.expressions?.length > 0 && <div className="mt-1 text-sm"><span className="label inline">Useful expressions: </span>{p.expressions.join(' · ')}</div>}
    </div>; })}
    {wrong.length > 0 || s.productive?.length > 0 ? <div className="grid md:grid-cols-2 gap-3 mt-4 text-sm"><div className="rounded-xl bg-[var(--bg)] p-3"><div className="font-semibold mb-1">Common mistakes</div><ul className="list-disc pl-5 muted space-y-0.5">{spec.mistakes.map(m => <li key={m}>{m}</li>)}</ul></div><div className="rounded-xl bg-[var(--bg)] p-3"><div className="font-semibold mb-1">Recommended strategies</div><ul className="list-disc pl-5 muted space-y-0.5">{spec.strategies.map(m => <li key={m}>{m}</li>)}</ul></div></div> : null}
  </div>;
}
export function Rubric({ title, kind, scores, comment }: { title: string; kind: 'write' | 'speak'; scores?: Record<string, number | null>; comment?: string }) {
  const crit = kind === 'write' ? WRITING_CRITERIA : SPEAKING_CRITERIA;
  return <div className="mt-3 rounded-lg border border-[var(--line)] p-3"><div className="text-sm font-semibold mb-2">{title}</div><div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">{crit.map(c => { const v = scores?.[c]; return <div key={c} className="flex items-center justify-between gap-2 text-sm"><span className="muted">{c}</span><span className="font-semibold whitespace-nowrap">{v == null ? '—' : `${v} / 5`}</span></div>; })}</div>{comment && <p className="text-sm mt-2 whitespace-pre-line">{comment}</p>}</div>;
}
export function AiBlock({ a, hasTeacher }: { a: any; hasTeacher?: boolean }) {
  return <div className="mt-3 space-y-3">
    {!hasTeacher && <Rubric title="AI-assisted assessment (reviewed by your teacher)" kind={a.kind} scores={a.scores} comment={a.summary} />}
    {a.note && <p className="text-xs muted">{a.note}</p>}
    {a.errors?.length > 0 && <div><div className="label">Corrections</div><ul className="space-y-1.5 text-sm">{a.errors.map((e: any, i: number) => <li key={i}><mark className="bg-red-200 text-red-900 rounded px-1">{e.quote}</mark> → <span className="font-semibold text-emerald-700 dark:text-emerald-400">{e.correction}</span><span className="muted"> — {e.explanation}</span></li>)}</ul></div>}
    {a.vocabulary?.length > 0 && <div><div className="label">Vocabulary upgrades</div><ul className="list-disc pl-5 text-sm">{a.vocabulary.map((v: string, i: number) => <li key={i}>{v}</li>)}</ul></div>}
    {a.structures?.length > 0 && <div><div className="label">Improved sentence structures</div><ul className="list-disc pl-5 text-sm">{a.structures.map((v: string, i: number) => <li key={i}>{v}</li>)}</ul></div>}
    {a.revised && <details><summary className="text-sm font-semibold cursor-pointer">Revised version of your response</summary><p className="text-sm mt-2 rounded-lg bg-[var(--bg)] p-3 whitespace-pre-line">{a.revised}</p></details>}
    {a.recommendations?.length > 0 && <div><div className="label">Personalised recommendations</div><ul className="list-disc pl-5 text-sm">{a.recommendations.map((v: string, i: number) => <li key={i}>{v}</li>)}</ul></div>}
  </div>;
}
