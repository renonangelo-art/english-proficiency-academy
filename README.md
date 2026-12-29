# Mr. Renon's English Proficiency Academy

An independent, unofficial practice platform for the Duolingo English Test (DET). Not affiliated with or endorsed by Duolingo.

Next.js (App Router, TypeScript, Tailwind) · Supabase (PostgreSQL, Auth, Storage) · Recharts · jsPDF · Vercel AI Gateway · Vercel.

## What is in this repository

| Path | Purpose |
| --- | --- |
| `content/` | The question bank: 110 practice sets (10 for each of 11 question types), 34 photographs' notes and model answers, 10 mock examinations. `content/build.mjs` compiles and validates it. |
| `supabase/schema.sql` | Tables, row-level security policies and storage buckets. Safe to re-run. |
| `scripts/setup.mjs` | Runs before every build: applies the schema, uploads photographs, loads content, creates the sample accounts. |
| `src/app/student`, `src/app/teacher` | The two portals. |
| `src/app/api` | `attempt` (start, autosave, submit and mark), `audio` (neural text-to-speech, cached), `teacher` (accounts, AI assessment, email), `selftest`. |
| `src/lib/mark.ts` | Automatic marking. Answer keys never reach the browser before submission. |
| `src/lib/assess.ts` | AI-assisted writing and speaking assessment (teacher approval required before release). |
| `src/lib/report.ts` | Parent report data and A4 PDF (English, Vietnamese, bilingual). |

## Deployment (Vercel)

1. Push this repository to GitHub and connect it to the Vercel project.
2. In the Vercel project, open **Storage → Create Database → Supabase** and connect it to the project. This supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `POSTGRES_URL_NON_POOLING`.
3. Add the variables listed in `.env.example` under **Settings → Environment Variables** (at least the four `SEED_…` ones).
4. Deploy. The build log prints `[setup] schema applied`, `photos ready`, `content ready` and the sample accounts it created.
5. In Supabase → **Authentication → URL Configuration**, set **Site URL** to the live address and add `https://<your-domain>/reset` to **Redirect URLs**. Teacher password-recovery emails need this.
6. Vercel → **Settings → Deployment Protection**: make sure the production domain is not behind Vercel Authentication, or students cannot open the site.

## Accounts

- Teachers sign in with an email address; students with a username (no student email is collected).
- Sample accounts created on first deploy: teacher = `SEED_TEACHER_EMAIL`; students = `student1`, `student2` with `SEED_STUDENT_PASSWORD`. Change these passwords after the first sign-in (Settings in each portal).
- Create real students in **Teacher Portal → Student Management** (single, or import `.xlsx` / `.csv` with headings Name, Class, Target, Parent Email). Passwords are shown once.

## Maintenance

- **Content edits made in the Teacher Portal are kept.** A set marked "Edited" is never overwritten by a later deploy. To change the built-in content for everyone, edit the files in `content/` and redeploy.
- **Listening audio** is generated on first use with neural voices and stored permanently in Supabase Storage (`media/audio`). Use *Question Bank → Listening audio → Generate missing audio* to prepare everything in advance, or upload your own recording for any clip.
- **AI assessment** uses Vercel AI Gateway and is billed per use to the Vercel account. Switch it off in *Teacher Portal → Settings*; responses are then held as "Pending teacher review".
- **Email to parents** needs a Resend account: set `RESEND_API_KEY` and `REPORT_FROM_EMAIL`. Without them, download the PDF and send it yourself.
- **Self-test:** set `SELFTEST_TOKEN` to a long random value and open `/api/selftest?token=<value>`. It creates temporary accounts, checks sign-in, marking, permissions, storage and audio, and removes them. Unset the variable afterwards.
- **Backups:** Supabase dashboard → Database → Backups. Student recordings are in the private `recordings` bucket.
- **Removing a student's data:** delete the user in Supabase → Authentication; their profile, attempts and feedback are removed with it. Delete their folder in the `recordings` bucket.

## Scores

Percentages are internal practice scores. The platform does not convert them into DET scores: no validated conversion exists for these materials. The "readiness benchmark" on progress pages is a classroom benchmark set by the teacher, and is labelled as such.

## Local development

```
npm install
cp .env.example .env.local   # fill in the Supabase values
npm run setup                # optional: apply schema and content
npm run dev
```
