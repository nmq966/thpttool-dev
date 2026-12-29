-- Giai đoạn 2a. Chạy một lần trong SQL Editor.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.teacher (user_id uuid primary key references auth.users on delete cascade);
alter table private.teacher enable row level security;
revoke all on private.teacher from public, anon, authenticated;

create function private.is_teacher() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.teacher t where t.user_id = (select auth.uid())) $$;
revoke all on function private.is_teacher() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_teacher() to authenticated;

create function private.touch_updated_at() returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

create table public.textbook_series (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 200),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.textbook_series for each row execute function private.touch_updated_at();
alter table public.textbook_series enable row level security;
revoke all on public.textbook_series from public, anon, authenticated;
grant select, delete on public.textbook_series to authenticated;
grant insert (name), update (name) on public.textbook_series to authenticated;
create policy teacher_all on public.textbook_series for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));

create table public.curriculum_topics (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.textbook_series on delete restrict,
  grade smallint not null check (grade in (10,11,12)),
  orientation text not null default 'chung' check (orientation in ('chung','ict','cs')),
  title text not null check (char_length(trim(title)) between 1 and 200),
  position int not null default 0,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.curriculum_topics for each row execute function private.touch_updated_at();
alter table public.curriculum_topics enable row level security;
revoke all on public.curriculum_topics from public, anon, authenticated;
grant select, delete on public.curriculum_topics to authenticated;
grant insert (series_id, grade, orientation, title, position), update (series_id, grade, orientation, title, position) on public.curriculum_topics to authenticated;
create policy teacher_all on public.curriculum_topics for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.curriculum_topics on delete restrict,
  number int not null check (number > 0),
  title text not null check (char_length(trim(title)) between 1 and 200),
  duplicated_from_id uuid references public.lessons on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.lessons for each row execute function private.touch_updated_at();
alter table public.lessons enable row level security;
revoke all on public.lessons from public, anon, authenticated;
grant select, delete on public.lessons to authenticated;
grant insert (topic_id, number, title, duplicated_from_id), update (topic_id, number, title, duplicated_from_id) on public.lessons to authenticated;
create policy teacher_all on public.lessons for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));

create table public.lesson_sections (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  title text not null default '',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.lesson_sections for each row execute function private.touch_updated_at();
alter table public.lesson_sections enable row level security;
revoke all on public.lesson_sections from public, anon, authenticated;
grant select, delete on public.lesson_sections to authenticated;
grant insert (lesson_id, title, position), update (lesson_id, title, position) on public.lesson_sections to authenticated;
create policy teacher_all on public.lesson_sections for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));

create table public.lesson_slides (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.lesson_sections on delete cascade,
  layout text not null default 'default',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.lesson_slides for each row execute function private.touch_updated_at();
alter table public.lesson_slides enable row level security;
revoke all on public.lesson_slides from public, anon, authenticated;
grant select, delete on public.lesson_slides to authenticated;
grant insert (section_id, layout, position), update (section_id, layout, position) on public.lesson_slides to authenticated;
create policy teacher_all on public.lesson_slides for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));

create table public.lesson_blocks (
  id uuid primary key default gen_random_uuid(),
  slide_id uuid not null references public.lesson_slides on delete cascade,
  type text not null check (type in ('text','code')),
  content jsonb not null default '{}',
  schema_version int not null default 1,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.lesson_blocks for each row execute function private.touch_updated_at();
alter table public.lesson_blocks enable row level security;
revoke all on public.lesson_blocks from public, anon, authenticated;
grant select, delete on public.lesson_blocks to authenticated;
grant insert (slide_id, type, content, schema_version, position), update (slide_id, type, content, schema_version, position) on public.lesson_blocks to authenticated;
create policy teacher_all on public.lesson_blocks for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));
create index on public.curriculum_topics (series_id);
create index on public.lessons (topic_id);
create index on public.lesson_sections (lesson_id);
create index on public.lesson_slides (section_id);
create index on public.lesson_blocks (slide_id);
commit;
