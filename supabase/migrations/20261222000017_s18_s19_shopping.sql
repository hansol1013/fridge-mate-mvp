-- S18·S19. 검색에서 살 것에 담기, 산 재료 다시 남기기, 빼기 (docs/slices.md S18·S19, decisions.md D13·D16)
-- 바뀌는 것: 함수 여섯 개를 더한다. 표와 이미 있는 살 것·재료는 바꾸지 않는다.
--   - add_search_to_shopping: 검색한 이름을 살 것(source=search)에 담는다. 이미 살 것에 있으면 담지 않고 null
--     보관 구분은 레시피로 담을 때(S16)와 같다: 우리 가구가 전에 남긴 같은 이름의 구분, 없으면 '기타'
--   - undo_search_shopping: 방금 담은 것 되돌리기 (내가 담았고 아직 안 산 것)
--   - buy_shopping_items: 산 재료 여러 개를 냉장고에 남기고 살 것에서 뺀다(resolution=bought). 하나라도 안 되면 모두 안 한다
--   - undo_buy_shopping_items: 방금 남긴 재료를 지우고(기록은 남김) 살 것을 다시 연다
--   - skip_shopping_item: "빼기" (resolution=skipped)
--   - undo_skip_shopping_item: "빼기" 되돌리기
-- 권한: 같은 가구 구성원 누구나 (D5). 되돌리기는 방금 누른 사람만. 표에 직접 쓰는 권한은 여전히 없고 함수만 쓴다.
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S13·S16·S23 을 먼저 적용)

create function public.add_search_to_shopping(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
  nm text := btrim(coalesce(p_name, ''));
  st text;
  new_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;
  if char_length(nm) not between 1 and 50 then
    raise exception 'invalid_name';
  end if;

  if exists (
    select 1 from public.shopping_items s
    where s.household_id = hid and s.name = nm and s.resolution is null
  ) then
    return null;
  end if;

  select i.storage into st
  from public.items i
  where i.household_id = hid and i.name = nm
  order by i.created_at desc
  limit 1;

  insert into public.shopping_items (household_id, name, storage, source, created_by)
  values (hid, nm, coalesce(st, '기타'), 'search', uid)
  returning id into new_id;
  return new_id;
end;
$$;

create function public.undo_search_shopping(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  delete from public.shopping_items
  where id = p_id
    and household_id = public.my_household_id()
    and source = 'search'
    and created_by = uid
    and resolution is null;
  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

-- p_items: [{"id": 살 것 id, "storage": "냉장", "expires_on": "2026-12-29" 또는 null}, …]
-- 이름은 화면에서 받지 않고 살 것에 적힌 이름을 쓴다. 새 재료 id 목록을 돌려준다.
create function public.buy_shopping_items(p_items jsonb)
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
  r record;
  nm text;
  new_id uuid;
  added uuid[] := '{}';
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'invalid_items';
  end if;

  for r in
    select x.id, x.storage, x.expires_on
    from jsonb_to_recordset(p_items) as x(id uuid, storage text, expires_on date)
    order by x.id -- 두 사람이 동시에 눌러도 서로 기다리다 멈추지 않게 같은 순서로 잠근다
  loop
    -- 아직 살 것에 있는 것만. 가족이 먼저 사거나 뺐으면(또는 같은 id 가 두 번이면) 모두 멈춘다
    update public.shopping_items
    set resolution = 'bought', resolved_by = uid, resolved_at = now()
    where id = r.id and household_id = hid and resolution is null
    returning name into nm;
    if not found then
      raise exception 'not_open';
    end if;

    insert into public.items (household_id, name, storage, expires_on, created_by)
    values (hid, btrim(nm), r.storage, r.expires_on, uid)
    returning id into new_id;
    added := added || new_id;
  end loop;

  return added;
end;
$$;

create function public.undo_buy_shopping_items(p_item_ids uuid[], p_shopping_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
  mine uuid[];
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;

  select array_agg(id) into mine
  from public.items
  where id = any (coalesce(p_item_ids, '{}'))
    and household_id = hid
    and created_by = uid
    and deleted_at is null;
  if mine is null then
    raise exception 'not_allowed';
  end if;
  perform public.delete_items(mine);

  update public.shopping_items
  set resolution = null, resolved_by = null, resolved_at = null
  where id = any (coalesce(p_shopping_ids, '{}'))
    and household_id = hid
    and resolution = 'bought'
    and resolved_by = uid;
end;
$$;

create function public.skip_shopping_item(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  update public.shopping_items
  set resolution = 'skipped', resolved_by = uid, resolved_at = now()
  where id = p_id
    and household_id = public.my_household_id()
    and resolution is null;
  if not found then
    raise exception 'not_open';
  end if;
end;
$$;

create function public.undo_skip_shopping_item(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  update public.shopping_items
  set resolution = null, resolved_by = null, resolved_at = null
  where id = p_id
    and household_id = public.my_household_id()
    and resolution = 'skipped'
    and resolved_by = uid;
  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

revoke execute on function public.add_search_to_shopping(text) from public, anon;
grant execute on function public.add_search_to_shopping(text) to authenticated;
revoke execute on function public.undo_search_shopping(uuid) from public, anon;
grant execute on function public.undo_search_shopping(uuid) to authenticated;
revoke execute on function public.buy_shopping_items(jsonb) from public, anon;
grant execute on function public.buy_shopping_items(jsonb) to authenticated;
revoke execute on function public.undo_buy_shopping_items(uuid[], uuid[]) from public, anon;
grant execute on function public.undo_buy_shopping_items(uuid[], uuid[]) to authenticated;
revoke execute on function public.skip_shopping_item(uuid) from public, anon;
grant execute on function public.skip_shopping_item(uuid) to authenticated;
revoke execute on function public.undo_skip_shopping_item(uuid) from public, anon;
grant execute on function public.undo_skip_shopping_item(uuid) to authenticated;
