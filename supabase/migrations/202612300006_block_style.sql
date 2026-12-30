-- Style riêng cho block. Chạy một lần trong SQL Editor.
begin;
alter table public.lesson_blocks add style jsonb not null default '{}'
  check (jsonb_typeof(style) = 'object' and pg_column_size(style) < 1000);
grant insert (style), update (style) on public.lesson_blocks to authenticated;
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
      insert into public.lesson_blocks (slide_id, type, content, schema_version, position, frame, asset_id, style)
      select new_slide, b.type, b.content, b.schema_version, b.position, b.frame, b.asset_id, b.style
      from public.lesson_blocks b where b.slide_id = sl.id;
    end loop;
  end loop;
  return new_lesson;
end $$;
commit;
