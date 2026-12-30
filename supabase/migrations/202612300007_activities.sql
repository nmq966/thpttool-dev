-- Đợt 5a. Chạy một lần trong SQL Editor.
begin;
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  config jsonb not null check (jsonb_typeof(config) = 'object' and pg_column_size(config) < 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.activities for each row execute function private.touch_updated_at();
alter table public.activities enable row level security;
revoke all on public.activities from public, anon, authenticated;
grant select, delete on public.activities to authenticated;
grant insert (title, config), update (title, config) on public.activities to authenticated;
create policy teacher_all on public.activities for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));
alter table public.lesson_blocks drop constraint lesson_blocks_type_check;
alter table public.lesson_blocks add constraint lesson_blocks_type_check check (type in ('text','code','image','video','audio','activity'));
commit;
