import { generateText, transcribe } from 'ai';
import { admin, setting } from './server';
import { WRITING_CRITERIA, SPEAKING_CRITERIA } from './spec';
import type { Section } from './mark';

const MODEL = process.env.AI_MODEL || 'anthropic/claude-sonnet-5.6';
const STT = (process.env.AI_STT_MODEL || 'inworld/inworld-stt-1.5,elevenlabs/scribe-v2').split(',');
export type AiFeedback = { kind: 'write' | 'speak'; empty?: boolean; transcript?: string; scores: Record<string, number | null>; percent: number | null; summary: string; errors: { quote: string; correction: string; explanation: string }[]; vocabulary: string[]; structures: string[]; revised: string; recommendations: string[]; note?: string };

async function transcribeRecording(db: ReturnType<typeof admin>, path: string) {
  const { data, error } = await db.storage.from('recordings').download(path);
  if (error || !data) throw new Error('Recording not found');
  const audio = new Uint8Array(await data.arrayBuffer()); let last: any;
  for (const model of STT) { try { const r = await transcribe({ model: model.trim(), audio }); return r.text; } catch (e) { last = e; } }
  throw last;
}

async function rubric(kind: 'write' | 'speak', prompt: string, text: string, model?: string): Promise<AiFeedback> {
  const criteria = kind === 'write' ? WRITING_CRITERIA : SPEAKING_CRITERIA.filter(c => !/Fluency|Pronunciation/.test(c));
  const sys = `You are an experienced ESL examiner preparing Grade 8–9 learners (target CEFR C1) for the Duolingo English Test. Assess the ${kind === 'write' ? 'written response' : 'transcript of a spoken response'} strictly but encouragingly. Score each criterion from 0 to 5 (5 = secure C1, 4 = B2+, 3 = B2, 2 = B1, 1 = A2, 0 = no evidence). Reply with JSON only, no markdown, in this shape:
{"scores":{${criteria.map(c => `"${c}":0`).join(',')}},"summary":"2-3 sentences for the student","errors":[{"quote":"exact words from the response","correction":"corrected words","explanation":"short reason"}],"vocabulary":["weak word -> stronger alternative"],"structures":["original sentence -> improved sentence"],"revised":"a corrected version of the student's own response, keeping their ideas","recommendations":["specific next step"]}
Give at most 8 errors, 5 vocabulary items, 3 structures and 3 recommendations. Never invent content the student did not produce. This is practice feedback, not an official score.`;
  const { text: out } = await generateText({ model: MODEL, system: sys, prompt: `TASK PROMPT:\n${prompt}\n\nSTUDENT RESPONSE:\n${text}${model ? `\n\nREFERENCE C1 SAMPLE (for calibration only):\n${model}` : ''}` });
  const j = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1));
  const scores: Record<string, number | null> = {}; (kind === 'write' ? WRITING_CRITERIA : SPEAKING_CRITERIA).forEach(c => (scores[c] = typeof j.scores?.[c] === 'number' ? Math.max(0, Math.min(5, j.scores[c])) : null));
  const vals = Object.values(scores).filter((v): v is number => v != null);
  return { kind, scores, percent: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / (vals.length * 5)) * 100) : null, summary: j.summary || '', errors: j.errors || [], vocabulary: j.vocabulary || [], structures: j.structures || [], revised: j.revised || '', recommendations: j.recommendations || [], note: kind === 'speak' ? 'Fluency and pronunciation cannot be judged from a transcript. Your teacher will score them after listening to your recording.' : undefined };
}

// Runs AI-assisted assessment for every writing/speaking response in an attempt. Results stay teacher-only until released.
export async function assess(attemptId: string) {
  const db = admin();
  if (!(await setting(db, 'ai_enabled', true))) return { skipped: 'AI assessment is switched off in Settings.' };
  const { data: row } = await db.from('attempt_details').select('detail').eq('attempt_id', attemptId).single();
  if (!row) return { skipped: 'No details' };
  const detail = row.detail as { sections: Section[]; ai?: any; ai_rubric?: any; ai_error?: string };
  const ai: Record<string, Record<string, AiFeedback>> = {}; const aiRubric: Record<string, number> = {}; let failure = '';
  for (let i = 0; i < detail.sections.length; i++) {
    const s = detail.sections[i]; if (!s.productive.length) continue; ai[i] = {}; const percents: number[] = [];
    for (const p of s.productive) {
      try {
        let text = p.text || ''; let transcript: string | undefined;
        if (p.kind === 'speak') { if (!p.path) { ai[i][p.key] = empty(p.kind); percents.push(0); continue; } transcript = await transcribeRecording(db, p.path); text = transcript; }
        if (text.trim().split(/\s+/).filter(Boolean).length < 3) { ai[i][p.key] = { ...empty(p.kind), transcript }; percents.push(0); continue; }
        const fb = await rubric(p.kind, p.prompt, text, p.model); fb.transcript = transcript; ai[i][p.key] = fb; if (fb.percent != null) percents.push(fb.percent);
      } catch (e: any) { failure = String(e?.message || e).slice(0, 300); }
    }
    if (percents.length) aiRubric[i] = Math.round(percents.reduce((a, b) => a + b, 0) / percents.length);
  }
  await db.from('attempt_details').update({ detail: { ...detail, ai, ai_rubric: aiRubric, ai_error: failure || null, ai_at: new Date().toISOString() } }).eq('attempt_id', attemptId);
  return { ok: !failure, error: failure || undefined };
}
const empty = (kind: 'write' | 'speak'): AiFeedback => ({ kind, empty: true, scores: {}, percent: 0, summary: 'No response was recorded for this task, so it could not be assessed.', errors: [], vocabulary: [], structures: [], revised: '', recommendations: ['Attempt every task, even with a short answer: a partial answer always earns more than a blank one.'] });
