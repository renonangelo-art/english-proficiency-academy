// Turns the authored content into database rows: sets, keys, audio scripts, mock exams.
import { photos } from './photos.mjs';
import { readSelect, fillBlanks, readComplete, listenType } from './objective.mjs';
import { interactiveReading, interactiveListening } from './interactive.mjs';
import { interactiveWriting, readSpeak, interactiveSpeaking, writePhotoSets, speakPhotoSets } from './productive.mjs';

const level = n => (n <= 3 ? 'B2' : n <= 6 ? 'B2+' : n <= 9 ? 'C1' : 'C1+');
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, seed) { const r = rng(seed); const a = arr.map((v, i) => ({ v, i })); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// options with correct first -> shuffled options + correct index
function opts(list, seed) { const s = shuffle(list, seed); return { options: s.map(x => x.v), correct: s.findIndex(x => x.i === 0) }; }
// "sho[wn]" text -> segments + answers
function gaps(text) { const segs = []; const answers = []; const re = /([A-Za-zÀ-ÿ’'-]*)\[([^\]]+)\]/g; let last = 0, m; while ((m = re.exec(text))) { segs.push(text.slice(last, m.index)); segs.push({ shown: m[1], len: m[2].length }); answers.push(m[2]); last = re.lastIndex; } segs.push(text.slice(last)); return { segs, answers, full: text.replace(/\[([^\]]+)\]/g, '$1') }; }
const sentences = t => t.match(/[^.!?]+[.!?]+(?:\s|$)/g).map(s => s.trim());
const VOICES = ['a', 'b', 'c', 'd'];

export function build() {
  const sets = [], audio = [];
  const add = (type, n, title, topic, est, content, key) => sets.push({ id: `${type}-${n}`, type, set_no: n, title, level: level(n), topic, est_minutes: est, content, key });

  readSelect.forEach((s, i) => { const n = i + 1; const all = [...Object.keys(s.real), ...s.fake]; const words = shuffle(all, 100 + n).map(x => x.v);
    add('read_select', n, `Read and Select ${n}`, s.topic, 2, { words }, { real: Object.fromEntries(words.map(w => [w, w in s.real])), notes: s.real }); });

  fillBlanks.forEach((s, i) => { const n = i + 1; const items = [], answers = [], gloss = [], full = [];
    s.items.forEach(raw => { const [t, g] = raw.split('|'); const { segs, answers: a, full: f } = gaps(t); items.push({ before: segs[0], shown: segs[1].shown, len: segs[1].len, after: segs[2] }); answers.push(a[0]); gloss.push(g); full.push(f); });
    add('fill_blanks', n, `Fill in the Blanks ${n}`, s.topic, 3, { items }, { answers, gloss, full }); });

  readComplete.forEach((s, i) => { const n = i + 1; const passages = [], answers = [], full = [];
    s.passages.forEach(([title, t]) => { const g = gaps(t); passages.push({ title, segs: g.segs }); answers.push(g.answers); full.push(g.full); });
    add('read_complete', n, `Read and Complete ${n}`, s.topic, 9, { passages }, { answers, full }); });

  listenType.forEach((s, i) => { const n = i + 1; const items = s.items.map((t, j) => { const id = `lt-${n}-${j + 1}`; audio.push({ id, text: t, voice: VOICES[(n + j) % 4] }); return { audio: id }; });
    add('listen_type', n, `Listen and Type ${n}`, s.topic, 7, { items }, { answers: s.items }); });

  interactiveReading.forEach((s, i) => { const n = i + 1; const seed = 500 + n * 10;
    const p1segs = [], p1 = []; let last = 0, k = 0, m; const re = /\{([^}]+)\}/g; let p1full = '';
    while ((m = re.exec(s.p1))) { const o = opts(m[1].split('|'), seed + k++); p1segs.push(s.p1.slice(last, m.index)); p1segs.push({ options: o.options }); p1.push(o.correct); p1full += s.p1.slice(last, m.index) + m[1].split('|')[0]; last = re.lastIndex; }
    p1segs.push(s.p1.slice(last)); p1full += s.p1.slice(last);
    const [before, missing, after, distract] = s.p2; const p2o = opts([missing, ...distract], seed + 7);
    const p2full = `${before} ${missing} ${after}`; const sents = [...sentences(p1full), ...sentences(p2full)];
    const hl = s.highlight.map(([q, ans]) => { const idx = sents.indexOf(ans); if (idx < 0) throw new Error(`IR ${n}: highlight sentence not found: ${ans}`); return { q, idx }; });
    const idea = opts(s.idea, seed + 8), title = opts(s.titleQ, seed + 9);
    add('interactive_reading', n, s.title, s.topic, 8,
      { p1segs, p2: { before, after, options: p2o.options }, sentences: sents, highlightQs: hl.map(h => h.q), ideaOptions: idea.options, titleOptions: title.options },
      { p1, p2: p2o.correct, highlight: hl.map(h => h.idx), idea: idea.correct, title: title.correct, realTitle: s.title, passage: `${p1full}\n\n${p2full}` }); });

  interactiveListening.forEach((s, i) => { const n = i + 1; const seed = 800 + n * 10; const vOther = VOICES[n % 4];
    const complete = s.complete.map(([spoken, sentence], j) => { const id = `il-${n}-c${j + 1}`; audio.push({ id, text: spoken, voice: vOther }); return { audio: id, sentence }; });
    const turnKeys = []; const turns = s.turns.map(([line, ...choices], j) => { const id = `il-${n}-t${j + 1}`; audio.push({ id, text: line, voice: vOther }); const o = opts(choices, seed + j); turnKeys.push(o.correct); return { audio: id, options: o.options }; });
    add('interactive_listening', n, `Interactive Listening ${n}: ${s.topic}`, s.topic, 8, { scenario: s.scenario, you: s.you, other: s.other, complete, turns },
      { complete: s.complete.map(c => c[2]), completeScripts: s.complete.map(c => c[0]), turns: turnKeys, turnScripts: s.turns.map(t => ({ line: t[0], best: t[1] })), summary: s.summary }); });

  const note = id => { const p = photos.find(x => x.id === id); if (!p) throw new Error('missing photo ' + id); return p; };
  writePhotoSets.forEach((ids, i) => { const n = i + 1; add('write_photo', n, `Write About the Photo ${n}`, ids.map(id => note(id).title).join(' · '), 3, { photos: ids },
    { notes: ids.map(id => { const p = note(id); return { title: p.title, vocab: p.vocab, expressions: p.expressions, model: p.model_write }; }) }); });
  interactiveWriting.forEach((s, i) => { const n = i + 1; add('interactive_writing', n, `Interactive Writing ${n}: ${s.topic}`, s.topic, 8, { prompt: s.prompt, followup: s.followup }, { models: [s.model1, s.model2] }); });
  speakPhotoSets.forEach((id, i) => { const n = i + 1; const p = note(id); add('speak_photo', n, `Speak About the Photo ${n}`, p.title, 2, { photo: id }, { title: p.title, vocab: p.vocab, expressions: p.expressions, model: p.model_speak }); });
  readSpeak.forEach((s, i) => { const n = i + 1; add('read_speak', n, `Read, Then Speak ${n}: ${s.topic}`, s.topic, 2, { prompt: s.prompt, bullets: s.bullets }, { model: s.model }); });
  interactiveSpeaking.forEach((s, i) => { const n = i + 1; const v = VOICES[(n + 1) % 4]; const questions = s.questions.map((q, j) => { const id = `is-${n}-${j + 1}`; audio.push({ id, text: q, voice: v }); return { audio: id }; });
    add('interactive_speaking', n, `Interactive Speaking ${n}: ${s.topic}`, s.topic, 4, { topic: s.topic, questions }, { questions: s.questions, sample: s.sample }); });

  // 10 mixed mock examinations: each takes one set of every type, rotated so no mock repeats a practice-set combination.
  const ORDER = ['read_select', 'fill_blanks', 'read_complete', 'listen_type', 'interactive_reading', 'interactive_listening', 'write_photo', 'interactive_writing', 'speak_photo', 'read_speak', 'interactive_speaking'];
  const mocks = Array.from({ length: 10 }, (_, k) => { const band = k < 3 ? [1, 2, 3] : k < 6 ? [4, 5, 6] : k < 9 ? [7, 8, 9] : [10, 9, 8];
    return { id: `mock-${k + 1}`, title: `Mock Examination ${k + 1}`, level: level(k + 1), sections: ORDER.map((t, j) => `${t}-${band[(k + j) % band.length]}`) }; });
  return { sets, audio, mocks, photos };
}
if (process.argv[1]?.endsWith('build.mjs')) { const b = build(); const by = {}; b.sets.forEach(s => (by[s.type] = (by[s.type] || 0) + 1)); console.log(by, 'sets', b.sets.length, 'audio', b.audio.length, 'mocks', b.mocks.length, 'chars', b.audio.reduce((a, x) => a + x.text.length, 0)); }
