-- S23 냉장고에서 재료 여러 개를 골라 한 번에 지운다 (slices.md S23, decisions.md D8)
-- 새 표·칸은 없다. S12 delete_item 과 같은 방식: 행은 남기고 지운 시각·사람을 적고 item_events 에 deleted 기록.
--   delete_items(p_ids): 우리 가구의 아직 안 지운 재료만 지운다. 지운 개수를 돌려준다.
--   한 번에 처리한다 (하나라도 실패하면 모두 되돌아간다).
-- 권한: 로그인한 같은 가구 구성원 누구나 (D5). shopping_items 처럼 표에 직접 쓰는 권한은 주지 않고 함수만 쓴다.
-- 적용: Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S12 를 먼저 적용)

create function public.delete_items(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
  r public.items;
  n integer := 0;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;

  for r in
    select * from public.items
    where id = any (coalesce(p_ids, '{}'))
      and household_id = hid
      and deleted_at is null
    for update
  loop
    update public.items
    set deleted_at = now(),
        deleted_by = uid,
        updated_at = now()
    where id = r.id;

    insert into public.item_events (item_id, household_id, user_id, type, detail)
    values (r.id, hid, uid, 'deleted', jsonb_build_object('before', public.item_snapshot(r), 'bulk', true));
    n := n + 1;
  end loop;

  return n;
end;
$$;

revoke execute on function public.delete_items(uuid[]) from public, anon;
grant execute on function public.delete_items(uuid[]) to authenticated;
