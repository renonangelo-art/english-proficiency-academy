import { generateSpeech } from 'ai';
import { admin, setting } from '@/lib/server';
export const maxDuration = 60;
// Voice letters used in the content map to real neural voices (two providers, three accents).
const VOICES: Record<string, { model: string; voice: string; language?: string }> = {
  a: { model: 'microsoft/mai-voice-2', voice: 'en-US-Harper' }, b: { model: 'microsoft/mai-voice-2', voice: 'en-US-Ethan' },
  c: { model: 'deepgram/aura-2', voice: 'pandora', language: 'en' }, d: { model: 'deepgram/aura-2', voice: 'hyperion', language: 'en' },
};
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id') || '';
  try {
    const db = admin(); const { data: row } = await db.from('audio_scripts').select('*').eq('id', id).single();
    if (!row) return Response.json({ error: 'Unknown audio' }, { status: 404 });
    const pub = (p: string) => db.storage.from('media').getPublicUrl(p).data.publicUrl;
    if (row.path) return Response.redirect(pub(row.path), 302);
    const map = { ...VOICES, ...(await setting<Record<string, any>>(db, 'voices', {})) }; let bytes: Uint8Array | null = null; let err: any;
    for (const v of [map[row.voice] || map.a, map.a]) { try { const r = await generateSpeech({ model: v.model, text: row.text, voice: v.voice, language: v.language, outputFormat: 'mp3' }); bytes = r.audio.uint8Array; break; } catch (e) { err = e; } }
    if (!bytes) { console.error('tts failed', err); const fb = await setting(db, 'browser_voice_fallback', true); return Response.json({ error: 'Audio could not be generated.', text: fb ? row.text : undefined }, { status: 503 }); }
    const path = `audio/${id}.mp3`; const up = await db.storage.from('media').upload(path, bytes, { contentType: 'audio/mpeg', upsert: true });
    if (up.error) throw up.error; await db.from('audio_scripts').update({ path }).eq('id', id);
    return Response.redirect(pub(path), 302);
  } catch (e: any) { console.error(e); return Response.json({ error: e.message }, { status: 500 }); }
}
