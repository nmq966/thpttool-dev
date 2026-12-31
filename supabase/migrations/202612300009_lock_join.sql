-- Chặn vào phòng sau khi đã bắt đầu. Chạy một lần trong SQL Editor.
begin;
create or replace function public.join_session(p_code text, p_nickname text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.activity_sessions; name text := trim(p_nickname); token text;
begin
  select * into s from public.activity_sessions where code = p_code and status <> 'ended' and expires_at > now() for update;
  if not found then raise exception 'Mã phòng không đúng hoặc đã hết hạn'; end if;
  if s.status <> 'lobby' then raise exception 'Phòng đã bắt đầu, không nhận thêm người'; end if;
  if name is null or char_length(name) not between 2 and 20 then raise exception 'Biệt danh cần 2 đến 20 ký tự'; end if;
  if (select count(*) from public.session_participants where session_id = s.id) >= 50 then raise exception 'Phòng đã đầy'; end if;
  if exists (select 1 from public.session_participants where session_id = s.id and lower(nickname) = lower(name)) then
    raise exception 'Biệt danh này đã có người dùng';
  end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.session_participants (session_id, nickname, token_hash) values (s.id, name, sha256(convert_to(token, 'UTF8')));
  return jsonb_build_object('token', token, 'session_id', s.id);
end $$;

commit;
