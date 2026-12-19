-- S21 가구 이름·구성원·내 계정을 관리한다 (slices.md S21, decisions.md D5·D19)
-- 새 표는 없다. 모두 함수로만 바꾼다 (로그인한 사람만, 같은 가구만).
--   rename_household(p_name)        : 우리 가구 이름 고치기 (구성원 누구나, D5)
--   remove_household_member(p_user) : 같은 가구 구성원 내보내기. 그 사람이 남긴 재료도 지운다 (2026-12-19 사용자)
--   leave_household()               : 내가 가구에서 나가기. 마지막 한 명이면 거절. 남긴 재료는 가구에 남는다 (Figma S21-2)
--   delete_my_account()             : 회원 탈퇴. 내가 남긴 재료와 기록을 지우고 로그인 계정을 지운다 (2026-12-19 사용자)
--                                     혼자 남은 가구였으면 가구도 지운다
-- 내 이름 고치기는 profiles 의 기존 권한(본인만 display_name 바꾸기)을 쓴다.
-- 적용: Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S16 을 먼저 적용)

-- 1) 가구 이름 고치기 ------------------------------------------------------

create function public.rename_household(p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hid uuid := public.my_household_id();
  nm text := btrim(coalesce(p_name, ''));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;
  if char_length(nm) not between 1 and 30 then
    raise exception 'invalid_name';
  end if;
  update public.households set name = nm where id = hid;
end;
$$;

-- 2) 구성원 내보내기 -------------------------------------------------------

create function public.remove_household_member(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;
  -- 나 자신은 "가구에서 나가기"로 나간다
  if p_user = uid then
    raise exception 'not_allowed';
  end if;
  if not exists (
    select 1 from public.household_members where household_id = hid and user_id = p_user
  ) then
    raise exception 'not_found';
  end if;

  -- 그 사람이 이 가구에 남긴 재료를 지운다 (재료의 기록 item_events 도 함께 지워진다)
  delete from public.items where household_id = hid and created_by = p_user;
  -- 이 가구 알림을 더 받지 않는다
  delete from public.push_subscriptions where household_id = hid and user_id = p_user;
  delete from public.household_members where household_id = hid and user_id = p_user;
end;
$$;

-- 3) 가구에서 나가기 -------------------------------------------------------

create function public.leave_household()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;
  -- 마지막 구성원은 나갈 수 없다 (D19)
  if (select count(*) from public.household_members where household_id = hid) <= 1 then
    raise exception 'last_member';
  end if;

  delete from public.push_subscriptions where household_id = hid and user_id = uid;
  delete from public.household_members where household_id = hid and user_id = uid;
end;
$$;

-- 4) 회원 탈퇴 -------------------------------------------------------------
-- 로그인 계정(auth.users)을 지우려면 그 계정을 가리키는 칸을 먼저 정리해야 한다.
--   - 내가 남긴 재료, 내 재료 기록, 내가 담은 살 것, 내가 만든 초대 링크: 지운다
--   - 이미 냉장고에서 빠진 재료 중 내가 끝냄·지움·다 썼어요 한 것, 내가 사거나 뺀 살 것: 내 기록이므로 지운다
--     (누가·언제 칸은 짝으로만 있을 수 있어서 "누가"만 비울 수 없다) [가정]
--   - 내가 정한 쓰기/버리기 표시: 결정은 남기고 "누가"만 비운다
--   - 이름(profiles)·구성원·알림 구독은 계정을 지울 때 함께 지워진다

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  delete from public.items
  where created_by = uid or done_by = uid or deleted_by = uid or used_up_by = uid;
  delete from public.item_events where user_id = uid;
  update public.items set decided_by = null where decided_by = uid;
  delete from public.shopping_items where created_by = uid or resolved_by = uid;
  delete from public.household_invites where created_by = uid;

  delete from public.household_members where user_id = uid;
  -- 혼자 쓰던 가구는 가구째 지운다
  if hid is not null and not exists (
    select 1 from public.household_members where household_id = hid
  ) then
    delete from public.households where id = hid;
  end if;

  delete from auth.users where id = uid;
end;
$$;

-- 5) 권한 ------------------------------------------------------------------

revoke execute on function public.rename_household(text) from public, anon;
grant execute on function public.rename_household(text) to authenticated;
revoke execute on function public.remove_household_member(uuid) from public, anon;
grant execute on function public.remove_household_member(uuid) to authenticated;
revoke execute on function public.leave_household() from public, anon;
grant execute on function public.leave_household() to authenticated;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
