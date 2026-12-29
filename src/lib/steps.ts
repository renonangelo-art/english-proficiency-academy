import type { SetType } from './spec';
// A set is played as a list of steps. Shared by the test runner (client) and marking (server).
export type Step = { key: string; kind: 'yn' | 'gap' | 'ctest' | 'dictation' | 'dropdowns' | 'choice' | 'highlight' | 'complete' | 'write' | 'speak'; limit?: number; prep?: number; group?: string; groupLimit?: number; data: any; label: string };

export function buildSteps(type: SetType, c: any): Step[] {
  switch (type) {
    case 'read_select': return c.words.map((w: string, i: number) => ({ key: `w${i}`, kind: 'yn', limit: 5, data: { word: w }, label: `Word ${i + 1}` }));
    case 'fill_blanks': return c.items.map((it: any, i: number) => ({ key: `f${i}`, kind: 'gap', limit: 20, data: it, label: `Sentence ${i + 1}` }));
    case 'read_complete': return c.passages.map((p: any, i: number) => ({ key: `p${i}`, kind: 'ctest', limit: 180, data: p, label: `Passage ${i + 1}` }));
    case 'listen_type': return c.items.map((it: any, i: number) => ({ key: `l${i}`, kind: 'dictation', limit: 60, data: { audio: it.audio, plays: 3 }, label: `Sentence ${i + 1}` }));
    case 'interactive_reading': {
      const g = { group: 'ir', groupLimit: 480 }; const n1 = c.sentences.length; const p1count = sentCount(c.p1segs);
      return [
        { key: 'blanks', kind: 'dropdowns', ...g, data: { segs: c.p1segs }, label: 'Complete the sentences' },
        { key: 'missing', kind: 'choice', ...g, data: { passage: [c.sentences.slice(0, p1count).join(' '), `${c.p2.before} ▢ ${c.p2.after}`], question: 'Select the best sentence to fill in the blank (▢) in the passage.', options: c.p2.options }, label: 'Complete the passage' },
        ...c.highlightQs.map((q: string, i: number) => ({ key: `hl${i}`, kind: 'highlight' as const, ...g, data: { sentences: c.sentences, split: p1count, question: q }, label: 'Highlight the answer' })),
        { key: 'idea', kind: 'choice', ...g, data: { sentences: c.sentences, split: p1count, question: 'Select the idea that is expressed in the passage.', options: c.ideaOptions }, label: 'Identify the idea' },
        { key: 'title', kind: 'choice', ...g, data: { sentences: c.sentences, split: p1count, question: 'Select the best title for the passage.', options: c.titleOptions }, label: 'Title the passage' },
      ].map(s => ({ ...s, data: { ...s.data, n1 } })) as Step[];
    }
    case 'interactive_listening': {
      const g = { group: 'il', groupLimit: 390 };
      return [
        ...c.complete.map((x: any, i: number) => ({ key: `c${i}`, kind: 'complete' as const, ...g, data: { ...x, scenario: c.scenario, plays: 2 }, label: 'Listen and Complete' })),
        ...c.turns.map((t: any, i: number) => ({ key: `t${i}`, kind: 'choice' as const, ...g, data: { audio: t.audio, plays: 1, scenario: c.scenario, question: 'Select the best response.', options: t.options }, label: 'Listen and Respond' })),
        { key: 'summary', kind: 'write', limit: 75, data: { prompt: 'Summarise the conversation you just had.', scenario: c.scenario, min: 25 }, label: 'Summarise the conversation' },
      ];
    }
    case 'write_photo': return c.photos.map((p: string, i: number) => ({ key: `w${i}`, kind: 'write', limit: 60, data: { photo: p, prompt: 'Write one or more sentences that describe the photo.', min: 10 }, label: `Photo ${i + 1}` }));
    case 'interactive_writing': return [
      { key: 'w0', kind: 'write', limit: 300, prep: 30, data: { prompt: c.prompt, min: 60 }, label: 'Part 1' },
      { key: 'w1', kind: 'write', limit: 180, data: { prompt: c.followup, context: c.prompt, min: 40 }, label: 'Part 2 – follow-up' },
    ];
    case 'speak_photo': return [{ key: 's0', kind: 'speak', limit: 90, prep: 20, data: { photo: c.photo, prompt: 'Describe the photo aloud in as much detail as you can.' }, label: 'Speak about the photo' }];
    case 'read_speak': return [{ key: 's0', kind: 'speak', limit: 90, prep: 20, data: { prompt: c.prompt, bullets: c.bullets }, label: 'Read, then speak' }];
    case 'interactive_speaking': return c.questions.map((q: any, i: number) => ({ key: `s${i}`, kind: 'speak', limit: 35, data: { audio: q.audio, plays: 1, hidden: true, prompt: `Question ${i + 1} of ${c.questions.length}: listen, then answer aloud.` }, label: `Question ${i + 1}` }));
  }
}
function sentCount(segs: any[]) { const t = segs.map(s => (typeof s === 'string' ? s : 'x')).join(''); return (t.match(/[.!?]+(\s|$)/g) || []).length; }
export const words = (t: string) => (t || '').trim().split(/\s+/).filter(Boolean).length;
