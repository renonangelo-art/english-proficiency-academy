import { TYPES, type SetType } from './spec';
import { buildSteps } from './steps';

export type Item = { label: string; ok: boolean | null; given: string; expected: string; note?: string; score?: number };
export type Productive = { key: string; kind: 'write' | 'speak'; prompt: string; text?: string; path?: string; photo?: string; model?: string; vocab?: string[]; expressions?: string[] };
export type Section = { set_id: string; type: SetType; title: string; raw: number; max: number; percent: number | null; pending: boolean; items: Item[]; productive: Productive[]; transcript?: string; passage?: string };

const norm = (s: any) => String(s ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
function lcs(a: string[], b: string[]) { const d = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]); return d[a.length][b.length]; }

export function markSection(set: { id: string; type: SetType; title: string; content: any }, key: any, ans: Record<string, any>): Section {
  const c = set.content; const items: Item[] = []; const productive: Productive[] = []; let transcript: string | undefined; let passage: string | undefined;
  const t = set.type; const a = ans || {};
  const push = (label: string, ok: boolean, given: any, expected: string, note?: string, score?: number) => items.push({ label, ok, given: given == null || given === '' ? '(no answer)' : String(given), expected, note, score: score ?? (ok ? 1 : 0) });
  if (t === 'read_select') c.words.forEach((w: string, i: number) => { const real = !!key.real[w]; const g = a[`w${i}`]; push(w, g === real, g == null ? '' : g ? 'Yes' : 'No', real ? 'Yes – real word' : 'No – invented word', real ? `${w}: ${key.notes[w]}` : `“${w}” is not an English word.`); });
  if (t === 'fill_blanks') c.items.forEach((it: any, i: number) => { const g = norm(a[`f${i}`]); const exp = key.answers[i]; push(`Sentence ${i + 1}`, g === norm(exp), g ? it.shown + g : '', it.shown + exp, `${key.full[i]} (${it.shown + exp} = ${key.gloss[i]})`); });
  if (t === 'read_complete') c.passages.forEach((p: any, pi: number) => { const given = a[`p${pi}`] || []; const gapsegs = p.segs.filter((s: any) => typeof s !== 'string'); key.answers[pi].forEach((exp: string, gi: number) => { const g = norm(given[gi]); push(`${p.title} · gap ${gi + 1}`, g === norm(exp), g ? gapsegs[gi].shown + g : '', gapsegs[gi].shown + exp); }); passage = (passage ? passage + '\n\n' : '') + `${p.title}: ${key.full[pi]}`; });
  if (t === 'listen_type') { key.answers.forEach((exp: string, i: number) => { const g = norm(a[`l${i}`]).split(' ').filter(Boolean); const e = norm(exp).split(' '); const m = lcs(g, e); const acc = e.length ? m / Math.max(e.length, g.length) : 0; push(`Sentence ${i + 1}`, acc === 1, a[`l${i}`], exp, acc === 1 ? 'Perfect transcription.' : `${Math.round(acc * 100)}% of words correct. Check small words, endings and spelling.`, acc); }); transcript = key.answers.map((s: string, i: number) => `${i + 1}. ${s}`).join('\n'); }
  if (t === 'interactive_reading') {
    const dd = c.p1segs.filter((s: any) => typeof s !== 'string'); const g = a.blanks || [];
    dd.forEach((d: any, i: number) => push(`Complete the sentences · blank ${i + 1}`, g[i] === key.p1[i], d.options[g[i]] ?? '', d.options[key.p1[i]]));
    push('Complete the passage', a.missing === key.p2, c.p2.options[a.missing] ?? '', c.p2.options[key.p2], 'The correct sentence links the ideas before and after the gap.');
    key.highlight.forEach((idx: number, i: number) => push(`Highlight: ${c.highlightQs[i]}`, a[`hl${i}`] === idx, c.sentences[a[`hl${i}`]] ?? '', c.sentences[idx]));
    push('Identify the idea', a.idea === key.idea, c.ideaOptions[a.idea] ?? '', c.ideaOptions[key.idea], 'The main idea must cover the whole passage.');
    push('Title the passage', a.title === key.title, c.titleOptions[a.title] ?? '', c.titleOptions[key.title]);
    passage = key.passage;
  }
  if (t === 'interactive_listening') {
    key.complete.forEach((acc: string[], i: number) => { const g = norm(a[`c${i}`]); push(`Listen and Complete ${i + 1}`, acc.map(norm).includes(g), a[`c${i}`], acc[0], `You heard: “${key.completeScripts[i]}”`); });
    key.turns.forEach((idx: number, i: number) => push(`Listen and Respond ${i + 1}`, a[`t${i}`] === idx, c.turns[i].options[a[`t${i}`]] ?? '', c.turns[i].options[idx], `The other speaker said: “${key.turnScripts[i].line}”`));
    transcript = key.turnScripts.map((x: any) => `${c.other}: ${x.line}\n${c.you}: ${x.best}`).join('\n');
    productive.push({ key: 'summary', kind: 'write', prompt: `Summarise the conversation. Scenario: ${c.scenario}`, text: a.summary || '', model: key.summary });
  }
  if (t === 'write_photo') c.photos.forEach((p: string, i: number) => productive.push({ key: `w${i}`, kind: 'write', prompt: 'Write one or more sentences that describe the photo.', photo: p, text: a[`w${i}`] || '', model: key.notes[i].model, vocab: key.notes[i].vocab, expressions: key.notes[i].expressions }));
  if (t === 'interactive_writing') [c.prompt, c.followup].forEach((p: string, i: number) => productive.push({ key: `w${i}`, kind: 'write', prompt: p, text: a[`w${i}`] || '', model: key.models[i] }));
  if (t === 'speak_photo') productive.push({ key: 's0', kind: 'speak', prompt: 'Describe the photo aloud.', photo: c.photo, path: a.s0 || '', model: key.model, vocab: key.vocab, expressions: key.expressions });
  if (t === 'read_speak') productive.push({ key: 's0', kind: 'speak', prompt: `${c.prompt} ${c.bullets.join(' ')}`, path: a.s0 || '', model: key.model });
  if (t === 'interactive_speaking') { key.questions.forEach((q: string, i: number) => productive.push({ key: `s${i}`, kind: 'speak', prompt: q, path: a[`s${i}`] || '', model: i === 0 ? key.sample : undefined })); transcript = key.questions.map((q: string, i: number) => `Q${i + 1}. ${q}`).join('\n'); }
  const raw = items.reduce((s, x) => s + (x.score ?? 0), 0); const max = items.length;
  const isProd = !!TYPES[t].productive;
  return { set_id: set.id, type: t, title: set.title, raw: Math.round(raw * 100) / 100, max, percent: max && !(isProd && t !== 'interactive_listening' && false) ? Math.round((raw / max) * 100) : null, pending: productive.length > 0, items, productive, transcript, passage };
}
// What a student may see when answer keys are withheld (mock in progress or teacher setting).
export function redact(s: Section): Section { return { ...s, items: s.items.map(i => ({ label: i.label, ok: i.ok, given: i.given, expected: '—', score: i.score })), productive: s.productive.map(p => ({ ...p, model: undefined, vocab: undefined, expressions: undefined })), transcript: undefined, passage: undefined }; }

// Overall percent across sections: objective sections use their auto score; productive sections use rubric scores once available.
export function overall(sections: Section[], rubric: Record<string, number | undefined>) {
  const parts: number[] = []; let pending = false;
  sections.forEach((s, i) => { const r = rubric[String(i)]; if (TYPES[s.type].productive && s.type !== 'interactive_listening') { if (r == null) pending = true; else parts.push(r); } else if (s.type === 'interactive_listening') { if (r == null) { pending = true; if (s.percent != null) parts.push(s.percent); } else parts.push(Math.round(((s.percent ?? 0) * 8 + r * 2) / 10)); } else if (s.percent != null) parts.push(s.percent); });
  return { percent: parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null, pending };
}
void buildSteps;
