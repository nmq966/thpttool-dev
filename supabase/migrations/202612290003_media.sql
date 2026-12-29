-- Đợt 4a. Chạy một lần trong SQL Editor.
begin;
create table public.media_folders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid references public.media_folders on delete set null,
  name text not null check (char_length(trim(name)) between 1 and 200),
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.media_assets (folder_id);
create trigger touch before update on public.media_folders for each row execute function private.touch_updated_at();
create trigger touch before update on public.media_assets for each row execute function private.touch_updated_at();

alter table public.media_folders enable row level security;
alter table public.media_assets enable row level security;
revoke all on public.media_folders, public.media_assets from public, anon, authenticated;
grant select, delete on public.media_folders, public.media_assets to authenticated;
grant insert (name), update (name) on public.media_folders to authenticated;
grant insert (folder_id, name, storage_path, mime_type, size_bytes), update (folder_id, name) on public.media_assets to authenticated;
create policy teacher_all on public.media_folders for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));
create policy teacher_all on public.media_assets for all to authenticated
  using ((select private.is_teacher())) with check ((select private.is_teacher()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 52428800, array[
  'image/jpeg','image/png','image/webp','image/gif','video/mp4','audio/mpeg','application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);

create policy media_teacher on storage.objects for all to authenticated
  using (bucket_id = 'media' and (select private.is_teacher()))
  with check (bucket_id = 'media' and (select private.is_teacher()));
commit;
