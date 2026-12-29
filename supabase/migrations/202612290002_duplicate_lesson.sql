-- Đợt 2c. Chạy một lần trong SQL Editor. SECURITY INVOKER: RLS vẫn áp dụng.
begin;
create function public.duplicate_lesson(source_id uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  new_lesson uuid; new_section uuid; new_slide uuid;
  sec record; sl record;
begin
  insert into public.lessons (topic_id, number, title, duplicated_from_id)
  select l.topic_id,
         (select max(x.number) + 1 from public.lessons x where x.topic_id = l.topic_id),
         left(l.title, 190) || ' (bản sao)', l.id
  from public.lessons l where l.id = source_id
  returning id into new_lesson;
  if new_lesson is null then raise exception 'Không tìm thấy bài giảng'; end if;

  for sec in select * from public.lesson_sections where lesson_id = source_id loop
    insert into public.lesson_sections (lesson_id, title, position)
    values (new_lesson, sec.title, sec.position) returning id into new_section;
    for sl in select * from public.lesson_slides where section_id = sec.id loop
      insert into public.lesson_slides (section_id, layout, position)
      values (new_section, sl.layout, sl.position) returning id into new_slide;
      insert into public.lesson_blocks (slide_id, type, content, schema_version, position)
      select new_slide, b.type, b.content, b.schema_version, b.position
      from public.lesson_blocks b where b.slide_id = sl.id;
    end loop;
  end loop;
  return new_lesson;
end $$;
revoke all on function public.duplicate_lesson(uuid) from public, anon;
grant execute on function public.duplicate_lesson(uuid) to authenticated;
commit;
