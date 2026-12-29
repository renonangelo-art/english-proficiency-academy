-- Mr. Renon's English Proficiency Academy — database schema (idempotent)
create extension if not exists pgcrypto;

create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz default now()
);
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('student','teacher')),
  username text unique not null,
  full_name text not null,
  class_id uuid references classes on delete set null,
  target_score int default 130,
  parent_email text,
  parent_email_verified boolean default false,
  archived boolean default false,
  daily_goal int default 2,
  created_at timestamptz default now(),
  last_active timestamptz
);
create table if not exists photos (
  id text primary key,
  path text not null,
  active boolean default true,
  created_at timestamptz default now()
);
create table if not exists photo_notes (
  photo_id text primary key references photos on delete cascade,
  title text default '',
  description text default '',
  vocab jsonb default '[]',
  expressions jsonb default '[]',
  model_write text default '',
  model_speak text default ''
);
create table if not exists question_sets (
  id text primary key,
  type text not null,
  set_no int not null,
  title text not null,
  level text not null,
  topic text default '',
  content jsonb not null,
  est_minutes int default 5,
  published boolean default true,
  locked boolean default false,
  edited boolean default false,
  created_at timestamptz default now()
);
create table if not exists set_keys (
  set_id text primary key references question_sets on delete cascade,
  key jsonb not null
);
create table if not exists audio_scripts (
  id text primary key,
  text text not null,
  voice text default 'a',
  path text
);
create table if not exists mock_exams (
  id text primary key,
  title text not null,
  level text not null,
  sections jsonb not null,
  published boolean default true,
  created_at timestamptz default now()
);
create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  set_ids text[] default '{}',
  mock_id text references mock_exams on delete set null,
  class_id uuid references classes on delete cascade,
  student_id uuid references profiles on delete cascade,
  available_from timestamptz default now(),
  due_at timestamptz,
  timed boolean default true,
  max_attempts int default 2,
  release_keys boolean default true,
  created_at timestamptz default now()
);
create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles on delete cascade,
  set_id text references question_sets on delete cascade,
  mock_id text references mock_exams on delete cascade,
  assignment_id uuid references assignments on delete set null,
  set_type text,
  mode text not null default 'practice',
  status text not null default 'in_progress',
  answers jsonb default '{}',
  result jsonb,
  score numeric,
  auto_score numeric,
  time_spent int default 0,
  started_at timestamptz default now(),
  submitted_at timestamptz,
  ai_feedback jsonb,
  teacher_feedback jsonb,
  feedback_released boolean default false,
  revision_of uuid references attempts on delete set null
);
create index if not exists attempts_student_idx on attempts(student_id, submitted_at);
create table if not exists attempt_details (
  attempt_id uuid primary key references attempts on delete cascade,
  detail jsonb not null
);
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles on delete cascade,
  message text not null,
  read boolean default false,
  created_at timestamptz default now()
);
create table if not exists app_settings (
  key text primary key,
  value jsonb not null
);

create or replace function is_teacher() returns boolean language sql security definer stable set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and role = 'teacher') $$;
create or replace function my_class() returns uuid language sql security definer stable set search_path = public as
$$ select class_id from profiles where id = auth.uid() $$;

alter table classes enable row level security;
alter table profiles enable row level security;
alter table photos enable row level security;
alter table photo_notes enable row level security;
alter table question_sets enable row level security;
alter table set_keys enable row level security;
alter table audio_scripts enable row level security;
alter table mock_exams enable row level security;
alter table assignments enable row level security;
alter table attempts enable row level security;
alter table attempt_details enable row level security;
alter table notifications enable row level security;
alter table app_settings enable row level security;

do $$ declare t text; begin
  for t in select unnest(array['classes','profiles','photos','photo_notes','question_sets','set_keys','audio_scripts','mock_exams','assignments','attempts','attempt_details','notifications','app_settings']) loop
    execute format('drop policy if exists teacher_all on %I', t);
    execute format('create policy teacher_all on %I for all to authenticated using (is_teacher()) with check (is_teacher())', t);
  end loop;
end $$;

-- Students: read-only access to their own data. All student writes go through the server API.
drop policy if exists own_profile on profiles;
create policy own_profile on profiles for select to authenticated using (id = auth.uid());
drop policy if exists own_class on classes;
create policy own_class on classes for select to authenticated using (id = my_class());
drop policy if exists read_photos on photos;
create policy read_photos on photos for select to authenticated using (active);
drop policy if exists read_sets on question_sets;
create policy read_sets on question_sets for select to authenticated using (published);
drop policy if exists read_mocks on mock_exams;
create policy read_mocks on mock_exams for select to authenticated using (published);
drop policy if exists own_assignments on assignments;
create policy own_assignments on assignments for select to authenticated using (student_id = auth.uid() or (student_id is null and class_id = my_class()));
drop policy if exists own_attempts on attempts;
create policy own_attempts on attempts for select to authenticated using (student_id = auth.uid());
drop policy if exists own_notes on notifications;
create policy own_notes on notifications for select to authenticated using (student_id = auth.uid());
drop policy if exists own_notes_upd on notifications;
create policy own_notes_upd on notifications for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());
-- set_keys, audio_scripts, attempt_details, app_settings: teacher/service role only (no student policy).

insert into storage.buckets (id, name, public) values ('media','media',true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('recordings','recordings',false) on conflict (id) do nothing;
drop policy if exists rec_student_insert on storage.objects;
create policy rec_student_insert on storage.objects for insert to authenticated with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists rec_student_read on storage.objects;
create policy rec_student_read on storage.objects for select to authenticated using (bucket_id = 'recordings' and ((storage.foldername(name))[1] = auth.uid()::text or is_teacher()));
drop policy if exists media_teacher_write on storage.objects;
create policy media_teacher_write on storage.objects for all to authenticated using (bucket_id = 'media' and is_teacher()) with check (bucket_id = 'media' and is_teacher());
