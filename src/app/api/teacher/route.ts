import { who, json } from '@/lib/server';
import { assess } from '@/lib/assess';
export const maxDuration = 300;
const DOMAIN = 'students.epa.local';
const WORDS = ['River', 'Maple', 'Comet', 'Lotus', 'Falcon', 'Harbor', 'Cedar', 'Orbit', 'Coral', 'Summit', 'Ember', 'Willow'];
const pw = () => `${WORDS[Math.floor(Math.random() * WORDS.length)]}-${WORDS[Math.floor(Math.random() * WORDS.length)]}-${Math.floor(1000 + Math.random() * 9000)}`;
const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').slice(0, 24) || 'student';

export async function POST(req: Request) {
  const me = await who(req); if (!me || me.profile.role !== 'teacher') return json({ error: 'Teacher access only.' }, 403);
  const { db } = me; const b = await req.json();
  try {
    if (b.action === 'createStudents') {
      const out: any[] = [];
      for (const s of b.students as any[]) {
        if (!s.full_name?.trim()) continue;
        let username = slug(s.username || s.full_name); for (let n = 2; (await db.from('profiles').select('id').eq('username', username).maybeSingle()).data; n++) username = `${slug(s.username || s.full_name)}${n}`;
        const password = pw(); const { data, error } = await db.auth.admin.createUser({ email: `${username}@${DOMAIN}`, password, email_confirm: true });
        if (error) { out.push({ full_name: s.full_name, error: error.message }); continue; }
        let class_id = s.class_id || null;
        if (!class_id && s.class_name?.trim()) { const { data: c } = await db.from('classes').upsert({ name: s.class_name.trim() }, { onConflict: 'name' }).select().single(); class_id = c?.id || null; }
        const { error: e2 } = await db.from('profiles').insert({ id: data.user.id, role: 'student', username, full_name: s.full_name.trim(), class_id, target_score: Number(s.target_score) || 130, parent_email: s.parent_email || null });
        if (e2) { await db.auth.admin.deleteUser(data.user.id); out.push({ full_name: s.full_name, error: e2.message }); continue; }
        out.push({ full_name: s.full_name.trim(), username, password });
      }
      return json({ created: out });
    }
    if (b.action === 'resetPassword') { const password = pw(); const { error } = await db.auth.admin.updateUserById(b.id, { password }); if (error) throw error; return json({ password }); }
    if (b.action === 'deleteStudent') { const { data: p } = await db.from('profiles').select('role').eq('id', b.id).single(); if (p?.role !== 'student') return json({ error: 'Not a student.' }, 400); const { error } = await db.auth.admin.deleteUser(b.id); if (error) throw error; return json({ ok: true }); }
    if (b.action === 'assess') return json(await assess(b.attemptId));
    if (b.action === 'recordingUrl') { const { data, error } = await db.storage.from('recordings').createSignedUrl(b.path, 3600); if (error) throw error; return json({ url: data.signedUrl }); }
    if (b.action === 'emailReport') {
      const key = process.env.RESEND_API_KEY; if (!key) return json({ error: 'Email sending is not configured. Add a RESEND_API_KEY environment variable in Vercel (see the maintenance guide), or download the PDF and send it yourself.' }, 501);
      const { data: st } = await db.from('profiles').select('parent_email,parent_email_verified,full_name').eq('id', b.studentId).single();
      if (!st?.parent_email || !st.parent_email_verified) return json({ error: 'This student has no verified parent email address.' }, 400);
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ from: process.env.REPORT_FROM_EMAIL, to: st.parent_email, reply_to: me.user.email, subject: `Progress report – ${st.full_name}`, text: b.message, attachments: [{ filename: b.filename, content: b.pdfBase64 }] }) });
      if (!r.ok) return json({ error: `Email provider error: ${await r.text()}` }, 502); return json({ ok: true });
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (e: any) { console.error(e); return json({ error: e.message || 'Something went wrong.' }, 500); }
}
