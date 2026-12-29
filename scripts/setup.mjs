// Runs before `next build` on Vercel. Creates tables, storage, content and sample accounts.
// Safe to re-run: it never overwrites sets a teacher has edited, and never resets existing passwords.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { createClient } from '@supabase/supabase-js';
import { build } from '../content/build.mjs';

const env = process.env;
const dbUrl = env.POSTGRES_URL_NON_POOLING || env.POSTGRES_URL;
const supaUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;
if (!dbUrl || !supaUrl || !serviceKey) {
  console.warn('[setup] Supabase environment variables not found — skipping database setup. Connect Supabase to this Vercel project and redeploy.');
  process.exit(0);
}

const root = path.resolve(import.meta.dirname, '..');
const db = new pg.Client({ connectionString: dbUrl.replace(/[?&]sslmode=[^&]*/g, ''), ssl: { rejectUnauthorized: false } });
const admin = createClient(supaUrl, serviceKey, { auth: { persistSession: false } });

async function main() {
  await db.connect();
  await db.query(fs.readFileSync(path.join(root, 'supabase/schema.sql'), 'utf8'));
  await db.query("notify pgrst, 'reload schema'");
  console.log('[setup] schema applied');
  const { sets, audio, mocks, photos } = build();

  // Photos -> storage (skip ones already uploaded)
  const { data: have } = await admin.storage.from('media').list('photos', { limit: 1000 });
  const existing = new Set((have || []).map(f => f.name));
  for (const p of photos) {
    const file = `${p.id}.jpg`;
    if (!existing.has(file)) {
      const { error } = await admin.storage.from('media').upload(`photos/${file}`, fs.readFileSync(path.join(root, 'public/photos', file)), { contentType: 'image/jpeg', upsert: true });
      if (error) throw error;
    }
    await db.query('insert into photos(id, path) values ($1,$2) on conflict (id) do nothing', [p.id, p.path]);
    await db.query(`insert into photo_notes(photo_id,title,description,vocab,expressions,model_write,model_speak) values ($1,$2,$3,$4,$5,$6,$7) on conflict (photo_id) do nothing`,
      [p.id, p.title, p.description, JSON.stringify(p.vocab), JSON.stringify(p.expressions), p.model_write, p.model_speak]);
  }
  console.log('[setup] photos ready:', photos.length);

  for (const s of sets) {
    await db.query(`insert into question_sets(id,type,set_no,title,level,topic,content,est_minutes) values ($1,$2,$3,$4,$5,$6,$7,$8)
      on conflict (id) do update set title=excluded.title, level=excluded.level, topic=excluded.topic, content=excluded.content, est_minutes=excluded.est_minutes where not question_sets.edited`,
      [s.id, s.type, s.set_no, s.title, s.level, s.topic, JSON.stringify(s.content), s.est_minutes]);
    await db.query(`insert into set_keys(set_id,key) values ($1,$2) on conflict (set_id) do update set key=excluded.key
      where not (select edited from question_sets where id=$1)`, [s.id, JSON.stringify(s.key)]);
  }
  for (const a of audio) await db.query('insert into audio_scripts(id,text,voice) values ($1,$2,$3) on conflict (id) do update set text=excluded.text, voice=excluded.voice, path = case when audio_scripts.text = excluded.text then audio_scripts.path else null end', [a.id, a.text, a.voice]);
  for (const m of mocks) await db.query('insert into mock_exams(id,title,level,sections) values ($1,$2,$3,$4) on conflict (id) do nothing', [m.id, m.title, m.level, JSON.stringify(m.sections)]);
  console.log('[setup] content ready:', sets.length, 'sets,', audio.length, 'audio scripts,', mocks.length, 'mock exams');

  // Sample accounts (created once; passwords come from environment variables)
  const cls = (await db.query(`insert into classes(name) values ('Sample Class') on conflict (name) do update set name=excluded.name returning id`)).rows[0].id;
  const accounts = [
    { email: env.SEED_TEACHER_EMAIL, password: env.SEED_TEACHER_PASSWORD, role: 'teacher', username: 'teacher', full_name: env.SEED_TEACHER_NAME || 'Mr. Renon Angelo Sobrevinas' },
    { email: 'student1@students.epa.local', password: env.SEED_STUDENT_PASSWORD, role: 'student', username: 'student1', full_name: 'Sample Student One', class_id: cls },
    { email: 'student2@students.epa.local', password: env.SEED_STUDENT_PASSWORD, role: 'student', username: 'student2', full_name: 'Sample Student Two', class_id: cls },
  ];
  for (const a of accounts) {
    if (!a.email || !a.password) { console.warn('[setup] skipped sample account', a.username, '(no credentials in env)'); continue; }
    const found = await db.query('select id from profiles where username=$1', [a.username]);
    if (found.rowCount) continue;
    let id;
    const { data, error } = await admin.auth.admin.createUser({ email: a.email, password: a.password, email_confirm: true });
    if (error) { const u = await db.query('select id from auth.users where email=$1', [a.email.toLowerCase()]); if (!u.rowCount) throw error; id = u.rows[0].id; } else id = data.user.id;
    await db.query('insert into profiles(id,role,username,full_name,class_id) values ($1,$2,$3,$4,$5) on conflict (id) do nothing', [id, a.role, a.username, a.full_name, a.class_id || null]);
    console.log('[setup] created sample account:', a.username);
  }
  await db.end();
}
main().catch(e => { console.error('[setup] FAILED', e); process.exit(1); });
