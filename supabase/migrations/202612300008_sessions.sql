-- Đợt 5b. Chạy một lần trong SQL Editor.
begin;
create table public.activity_sessions (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot->'questions') = 'array' and jsonb_array_length(snapshot->'questions') > 0),
  status text not null default 'lobby' check (status in ('lobby','open','paused','closed','revealed','ended')),
  current_question int not null default 0,
  ends_at timestamptz,
  paused_left numeric,
  expires_at timestamptz not null default now() + interval '1 hour',
  created_at timestamptz not null default now()
);
create unique index on public.activity_sessions (code) where status <> 'ended';
create table public.session_participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.activity_sessions on delete cascade,
  nickname text not null,
  token_hash bytea not null unique,
  created_at timestamptz not null default now()
);
create unique index on public.session_participants (session_id, lower(nickname));
create table public.participant_responses (
  participant_id uuid not null references public.session_participants on delete cascade,
  session_id uuid not null references public.activity_sessions on delete cascade,
  question_index int not null,
  answer int not null,
  is_correct boolean,
  score int not null default 0,
  primary key (participant_id, question_index)
);
create index on public.participant_responses (session_id);

do $$ declare t text; begin
  foreach t in array array['activity_sessions','session_participants','participant_responses'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('create policy teacher_all on public.%I for all to authenticated using ((select private.is_teacher())) with check ((select private.is_teacher()))', t);
  end loop;
end $$;
grant select, delete on public.activity_sessions, public.session_participants to authenticated;
grant select on public.participant_responses to authenticated;
grant insert (code, snapshot), update (status, current_question, ends_at, paused_left) on public.activity_sessions to authenticated;

-- Giáo viên (SECURITY INVOKER: RLS áp dụng)
create function public.create_session(p_snapshot jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare new_id uuid; new_code text;
begin
  if not private.is_teacher() then raise exception 'Không có quyền'; end if;
  update public.activity_sessions set status = 'ended' where status <> 'ended';
  new_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
  insert into public.activity_sessions (code, snapshot) values (new_code, p_snapshot) returning id into new_id;
  return new_id;
end $$;

create function public.control_session(p_id uuid, p_action text) returns jsonb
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
  elsif p_action = 'end' then
    update public.activity_sessions set status = 'ended' where id = p_id;
  end if;
  select * into s from public.activity_sessions where id = p_id;
  return jsonb_build_object('code', s.code, 'status', s.status, 'index', s.current_question, 'snapshot', s.snapshot,
    'seconds_left', case s.status when 'open' then greatest(extract(epoch from s.ends_at - now()), 0) when 'paused' then s.paused_left else 0 end);
end $$;

-- Học sinh (SECURITY DEFINER: đường duy nhất, không có quyền trên bảng)
create function public.join_session(p_code text, p_nickname text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.activity_sessions; name text := trim(p_nickname); token text;
begin
  select * into s from public.activity_sessions where code = p_code and status <> 'ended' and expires_at > now() for update;
  if not found then raise exception 'Mã phòng không đúng hoặc đã hết hạn'; end if;
  if name is null or char_length(name) not between 2 and 20 then raise exception 'Biệt danh cần 2 đến 20 ký tự'; end if;
  if (select count(*) from public.session_participants where session_id = s.id) >= 50 then raise exception 'Phòng đã đầy'; end if;
  if exists (select 1 from public.session_participants where session_id = s.id and lower(nickname) = lower(name)) then
    raise exception 'Biệt danh này đã có người dùng';
  end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.session_participants (session_id, nickname, token_hash) values (s.id, name, sha256(convert_to(token, 'UTF8')));
  return jsonb_build_object('token', token, 'session_id', s.id);
end $$;

create function public.get_session_state(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.session_participants; s public.activity_sessions; q jsonb; status text;
begin
  select * into p from public.session_participants where token_hash = sha256(convert_to(p_token, 'UTF8'));
  if not found then return null; end if;
  select * into s from public.activity_sessions where id = p.session_id;
  status := case when s.expires_at <= now() then 'ended' when s.status = 'open' and s.ends_at <= now() then 'closed' else s.status end;
  q := s.snapshot->'questions'->s.current_question;
  return jsonb_build_object('nickname', p.nickname, 'status', status, 'index', s.current_question,
    'question', case when status in ('open','closed','revealed') then jsonb_build_object('prompt', q->'prompt', 'options', q->'options') end,
    'answered', exists (select 1 from public.participant_responses r where r.participant_id = p.id and r.question_index = s.current_question),
    'seconds_left', case when status = 'open' then extract(epoch from s.ends_at - now()) else 0 end);
end $$;

create function public.submit_answer(p_token text, p_index int, p_answer int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare p public.session_participants; s public.activity_sessions; q jsonb; ok boolean; seconds numeric; points int := 0;
begin
  select * into p from public.session_participants where token_hash = sha256(convert_to(p_token, 'UTF8'));
  if not found then return false; end if;
  select * into s from public.activity_sessions where id = p.session_id;
  if s.status <> 'open' or s.current_question <> p_index or now() > s.ends_at or s.expires_at <= now() then return false; end if;
  q := s.snapshot->'questions'->p_index;
  if p_answer is null or p_answer < 0 or p_answer >= jsonb_array_length(q->'options') then return false; end if;
  if q->>'type' in ('mcq','truefalse') then
    ok := p_answer = (q->>'correct')::int;
    seconds := (q->>'seconds')::numeric;
    if ok then points := round(1000 * (0.5 + 0.5 * least(greatest(extract(epoch from s.ends_at - now()) / seconds, 0), 1))); end if;
  end if;
  insert into public.participant_responses (participant_id, session_id, question_index, answer, is_correct, score)
  values (p.id, s.id, p_index, p_answer, ok, points) on conflict do nothing;
  return true;
end $$;

revoke all on function public.create_session(jsonb), public.control_session(uuid, text),
  public.join_session(text, text), public.get_session_state(text), public.submit_answer(text, int, int) from public, anon, authenticated;
grant execute on function public.create_session(jsonb), public.control_session(uuid, text) to authenticated;
grant execute on function public.join_session(text, text), public.get_session_state(text), public.submit_answer(text, int, int) to anon, authenticated;
commit;
