-- Bỏ qua câu hỏi. Chạy một lần trong SQL Editor.
begin;
grant delete on public.participant_responses to authenticated;
create or replace function public.control_session(p_id uuid, p_action text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare s public.activity_sessions; total int; q int;
begin
  select * into s from public.activity_sessions where id = p_id for update;
  if not found then raise exception 'Không tìm thấy phòng'; end if;
  total := jsonb_array_length(s.snapshot->'questions');
  if (p_action = 'start' and s.status = 'lobby') or (p_action = 'next' and s.status = 'revealed' and s.current_question + 1 < total) then
    q := case when p_action = 'start' then 0 else s.current_question + 1 end;
    update public.activity_sessions set status = 'open', current_question = q, paused_left = null,
      ends_at = now() + make_interval(secs => (s.snapshot->'questions'->q->>'seconds')::int) where id = p_id;
  elsif p_action = 'pause' and s.status = 'open' then
    update public.activity_sessions set status = 'paused', paused_left = greatest(extract(epoch from s.ends_at - now()), 0) where id = p_id;
  elsif p_action = 'resume' and s.status = 'paused' then
    update public.activity_sessions set status = 'open', ends_at = now() + make_interval(secs => s.paused_left::float8) where id = p_id;
  elsif p_action = 'close' and s.status in ('open','paused') then
    update public.activity_sessions set status = 'closed' where id = p_id;
  elsif p_action = 'reveal' and s.status = 'closed' then
    update public.activity_sessions set status = 'revealed' where id = p_id;
  elsif p_action = 'skip' and s.status in ('open','paused','closed','revealed') then
    -- Bỏ qua trước khi công bố thì câu đó không tính điểm
    if s.status <> 'revealed' then
      delete from public.participant_responses where session_id = p_id and question_index = s.current_question;
    end if;
    if s.current_question + 1 < total then
      q := s.current_question + 1;
      update public.activity_sessions set status = 'open', current_question = q, paused_left = null,
        ends_at = now() + make_interval(secs => (s.snapshot->'questions'->q->>'seconds')::int) where id = p_id;
    else
      update public.activity_sessions set status = 'ended' where id = p_id;
    end if;
  elsif p_action = 'end' then
    update public.activity_sessions set status = 'ended' where id = p_id;
  end if;
  select * into s from public.activity_sessions where id = p_id;
  return jsonb_build_object('code', s.code, 'status', s.status, 'index', s.current_question, 'snapshot', s.snapshot,
    'seconds_left', case s.status when 'open' then greatest(extract(epoch from s.ends_at - now()), 0) when 'paused' then s.paused_left else 0 end);
end $$;

commit;
