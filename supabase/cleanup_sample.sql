-- Chỉ xóa dòng mẫu KHÔNG còn được tham chiếu.
begin;
delete from public.curriculum_topics t where t.is_sample
  and not exists (select 1 from public.lessons l where l.topic_id = t.id);
delete from public.textbook_series s where s.is_sample
  and not exists (select 1 from public.curriculum_topics t where t.series_id = s.id);
commit;
