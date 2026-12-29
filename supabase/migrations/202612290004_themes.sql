-- Theme T1. Chạy một lần trong SQL Editor, SAU migration 0003.
begin;
create table public.themes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 100),
  is_builtin boolean not null default false,
  tokens jsonb not null check (jsonb_typeof(tokens) = 'object' and pg_column_size(tokens) < 10000),
  schema_version int not null default 1,
  background_asset_id uuid references public.media_assets on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.themes for each row execute function private.touch_updated_at();
alter table public.themes enable row level security;
revoke all on public.themes from public, anon, authenticated;
grant select, delete on public.themes to authenticated;
grant insert (name, tokens, schema_version, background_asset_id), update (name, tokens, schema_version, background_asset_id) on public.themes to authenticated;
create policy read on public.themes for select to authenticated using ((select private.is_teacher()));
create policy ins on public.themes for insert to authenticated with check ((select private.is_teacher()) and not is_builtin);
create policy upd on public.themes for update to authenticated using ((select private.is_teacher()) and not is_builtin);
create policy del on public.themes for delete to authenticated using ((select private.is_teacher()) and not is_builtin);

do $$ declare t text; begin
  foreach t in array array['lessons','lesson_sections','lesson_slides'] loop
    execute format('alter table public.%I
      add theme_id uuid references public.themes on delete restrict,
      add theme_overrides jsonb not null default ''{}'' check (jsonb_typeof(theme_overrides) = ''object'' and pg_column_size(theme_overrides) < 10000),
      add background_asset_id uuid references public.media_assets on delete restrict', t);
    execute format('grant insert (theme_id, theme_overrides, background_asset_id), update (theme_id, theme_overrides, background_asset_id) on public.%I to authenticated', t);
  end loop;
end $$;
alter table public.lesson_blocks add frame jsonb;
grant insert (frame), update (frame) on public.lesson_blocks to authenticated;
create or replace function public.duplicate_lesson(source_id uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  new_lesson uuid; new_section uuid; new_slide uuid;
  sec record; sl record;
begin
  insert into public.lessons (topic_id, number, title, duplicated_from_id, theme_id, theme_overrides, background_asset_id)
  select l.topic_id,
         (select max(x.number) + 1 from public.lessons x where x.topic_id = l.topic_id),
         left(l.title, 190) || ' (bản sao)', l.id, l.theme_id, l.theme_overrides, l.background_asset_id
  from public.lessons l where l.id = source_id
  returning id into new_lesson;
  if new_lesson is null then raise exception 'Không tìm thấy bài giảng'; end if;

  for sec in select * from public.lesson_sections where lesson_id = source_id loop
    insert into public.lesson_sections (lesson_id, title, position, theme_id, theme_overrides, background_asset_id)
    values (new_lesson, sec.title, sec.position, sec.theme_id, sec.theme_overrides, sec.background_asset_id) returning id into new_section;
    for sl in select * from public.lesson_slides where section_id = sec.id loop
      insert into public.lesson_slides (section_id, layout, position, theme_id, theme_overrides, background_asset_id)
      values (new_section, sl.layout, sl.position, sl.theme_id, sl.theme_overrides, sl.background_asset_id) returning id into new_slide;
      insert into public.lesson_blocks (slide_id, type, content, schema_version, position, frame)
      select new_slide, b.type, b.content, b.schema_version, b.position, b.frame
      from public.lesson_blocks b where b.slide_id = sl.id;
    end loop;
  end loop;
  return new_lesson;
end $$;
commit;
