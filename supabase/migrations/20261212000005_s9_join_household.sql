-- S9. 초대 링크를 열어 같은 가구에 들어온다 (docs/slices.md, decisions.md D3·D4·D5)
-- 새 표 없음. 함수 2개를 추가한다.
-- 권한:
--   - 토큰으로 볼 수 있는 것은 가구 이름과 상태뿐 (invite_info)
--   - 유효한 토큰을 가진 로그인 사용자만, 가구가 없을 때만 들어간다 (join_household)
--   - household_invites 표를 직접 읽는 권한은 여전히 그 가구 구성원만 (S8 규칙 그대로)
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S8 을 먼저 적용)

-- 초대 링크 상태
--   ok            : 들어갈 수 있다
--   expired       : 만료됨
--   not_found     : 없는 링크
--   member_here   : 이미 이 가구 구성원
--   member_other  : 이미 다른 가구 구성원
create function public.invite_info(p_token text)
returns table (status text, household_name text, display_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  inv record;
  my_household uuid;
  my_name text;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select i.household_id, i.expires_at, h.name
    into inv
  from public.household_invites i
  join public.households h on h.id = i.household_id
  where i.token = p_token;

  if not found then
    return query select 'not_found'::text, null::text, null::text;
    return;
  end if;

  select household_id into my_household from public.household_members where user_id = uid;
  select p.display_name into my_name from public.profiles p where p.id = uid;

  if my_household = inv.household_id then
    return query select 'member_here'::text, inv.name, my_name;
  elsif my_household is not null then
    return query select 'member_other'::text, null::text, my_name;
  elsif inv.expires_at <= now() then
    return query select 'expired'::text, null::text, my_name;
  else
    return query select 'ok'::text, inv.name, my_name;
  end if;
end;
$$;

-- 이름 저장 + 가구에 구성원으로 들어가기를 한 번에
create function public.join_household(p_token text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  target uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if btrim(coalesce(p_display_name, '')) = '' then
    raise exception 'empty_name';
  end if;

  select household_id into target
  from public.household_invites
  where token = p_token and expires_at > now();
  if target is null then
    raise exception 'invalid_invite';
  end if;

  -- 가구가 없을 때만 (한 사람은 가구 하나, decisions.md D3)
  if exists (select 1 from public.household_members where user_id = uid) then
    raise exception 'already_in_household';
  end if;

  insert into public.profiles (id, display_name)
  values (uid, btrim(p_display_name))
  on conflict (id) do update set display_name = excluded.display_name;

  -- user_id 가 유일해서, 동시에 두 번 눌러도 한 번만 들어간다
  insert into public.household_members (household_id, user_id)
  values (target, uid);

  return target;
end;
$$;

revoke execute on function public.invite_info(text) from public, anon;
grant execute on function public.invite_info(text) to authenticated;
revoke execute on function public.join_household(text, text) from public, anon;
grant execute on function public.join_household(text, text) to authenticated;
