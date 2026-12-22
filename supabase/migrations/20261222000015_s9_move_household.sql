-- S9. 혼자 쓰던 사람이 초대받은 가구로 옮긴다 (docs/slices.md S9, decisions.md D4·D19, 2026-12-22 사용자)
-- 왜: 한 사람은 가구 하나(D3) + 마지막 한 명은 나갈 수 없음(D19) 때문에, 혼자 가구를 만든 사람은 초대를 받을 수 없었다.
-- 새 표는 없다. 함수 두 개만 더한다. 지금 있는 함수와 데이터는 바꾸지 않는다.
--   move_info(p_token)                      : 옮길 수 있는지, 가져갈 재료·살 것이 몇 개인지 (읽기만)
--   move_to_household(p_token, p_keep_items): 초대받은 가구로 옮기고, 혼자 쓰던 가구를 지운다
--     - p_keep_items = true  : 재료·재료 기록·살 것을 새 가구로 가져간다
--     - p_keep_items = false : 혼자 쓰던 가구와 함께 지운다 (되돌릴 수 없음)
-- 권한: 로그인한 사람만, 유효한 초대 링크가 있고, 지금 가구에 나 혼자일 때만.
-- 적용: Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S23 을 먼저 적용)

create function public.move_info(p_token text)
returns table (
  status text,               -- ok · expired · not_alone. 없는 링크이거나 옮길 일이 없으면 한 줄도 없다
  household_name text,       -- 초대받은 가구
  my_household_name text,    -- 지금 혼자 쓰는 가구
  item_count integer,        -- 지금 냉장고에 있는 재료
  shopping_count integer     -- 아직 안 산 살 것
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
  inv record;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select i.household_id, i.expires_at, h.name
    into inv
  from public.household_invites i
  join public.households h on h.id = i.household_id
  where i.token = p_token;
  if not found or hid is null or hid = inv.household_id then
    return;
  end if;

  if (select count(*) from public.household_members m where m.household_id = hid) > 1 then
    return query select 'not_alone'::text, null::text, null::text, 0, 0;
  elsif inv.expires_at <= now() then
    return query select 'expired'::text, null::text, null::text, 0, 0;
  else
    return query select
      'ok'::text,
      inv.name,
      (select h.name from public.households h where h.id = hid),
      (select count(*)::integer from public.items t
        where t.household_id = hid
          and t.done_at is null and t.deleted_at is null and t.used_up_at is null),
      (select count(*)::integer from public.shopping_items s
        where s.household_id = hid and s.resolution is null);
  end if;
end;
$$;

create function public.move_to_household(p_token text, p_keep_items boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
  target uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_keep_items is null then
    raise exception 'invalid_choice';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;

  select household_id into target
  from public.household_invites
  where token = p_token and expires_at > now();
  if target is null then
    raise exception 'invalid_invite';
  end if;
  if target = hid then
    raise exception 'already_here';
  end if;

  -- 지금 가구를 잠근다: 옮기는 사이에 다른 사람이 이 가구에 들어왔다가 함께 지워지는 일을 막는다
  perform 1 from public.households where id = hid for update;
  if (select count(*) from public.household_members where household_id = hid) <> 1
    or not exists (select 1 from public.household_members where household_id = hid and user_id = uid)
  then
    raise exception 'not_alone';
  end if;

  if p_keep_items then
    -- 같은 휴대폰 재료 번호가 새 가구에 이미 있으면 번호만 비운다 (재료는 그대로 옮긴다)
    update public.items t
    set household_id = target,
        local_id = case
          when exists (
            select 1 from public.items o
            where o.household_id = target and o.local_id = t.local_id
          ) then null
          else t.local_id
        end
    where t.household_id = hid;
    update public.item_events set household_id = target where household_id = hid;
    update public.shopping_items set household_id = target where household_id = hid;
  end if;

  -- 켜 둔 알림은 새 가구 알림으로 이어진다
  update public.push_subscriptions set household_id = target
  where household_id = hid and user_id = uid;

  update public.household_members set household_id = target, joined_at = now()
  where household_id = hid and user_id = uid;

  -- 비어 있는 옛 가구를 지운다. 두고 간 재료·살 것·초대 링크·목록을 연 날도 함께 지워진다
  delete from public.households where id = hid;

  return target;
end;
$$;

revoke execute on function public.move_info(text) from public, anon;
grant execute on function public.move_info(text) to authenticated;
revoke execute on function public.move_to_household(text, boolean) from public, anon;
grant execute on function public.move_to_household(text, boolean) to authenticated;
