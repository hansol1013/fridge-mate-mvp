-- S16 레시피의 없는 재료를 살 것에 담기 (slices.md S16, decisions.md D16·D17)
--   add_recipe_missing_to_shopping: 레시피 재료 중 고른 이름을 살 것(source=recipe)에 담는다
--     - 그 레시피의 재료가 아닌 이름은 무시한다
--     - 이미 살 것(아직 안 산 것)에 같은 이름이 있으면 다시 담지 않는다
--     - 보관 구분: 우리 가구가 전에 남긴 같은 이름 재료의 구분, 없으면 '기타' (2026-12-19 사용자)
--     - 담은 살 것 id 목록을 돌려준다 (되돌리기에 쓴다)
--   undo_recipe_shopping: 방금 담은 것(내가 담았고 아직 안 산 레시피 살 것)을 지운다 (토스트 "되돌리기")
-- 표는 새로 만들지 않는다. shopping_items 에 직접 쓰는 권한은 여전히 없고 함수만 쓴다.

create function public.add_recipe_missing_to_shopping(p_recipe_code text, p_names text[])
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.my_household_id();
  rid uuid;
  nm text;
  st text;
  new_id uuid;
  added uuid[] := '{}';
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'not_allowed';
  end if;

  select id into rid from public.recipes where code = p_recipe_code;
  if rid is null then
    raise exception 'not_found';
  end if;

  for nm in
    select distinct ri.ingredient_key
    from public.recipe_ingredients ri
    where ri.recipe_id = rid
      and ri.ingredient_key = any (coalesce(p_names, '{}'))
  loop
    continue when exists (
      select 1 from public.shopping_items s
      where s.household_id = hid and s.name = nm and s.resolution is null
    );

    select i.storage into st
    from public.items i
    where i.household_id = hid and i.name = nm
    order by i.created_at desc
    limit 1;

    insert into public.shopping_items (household_id, name, storage, source, created_by)
    values (hid, nm, coalesce(st, '기타'), 'recipe', uid)
    returning id into new_id;
    added := added || new_id;
    st := null;
  end loop;

  return added;
end;
$$;

create function public.undo_recipe_shopping(p_ids uuid[])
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
  where id = any (coalesce(p_ids, '{}'))
    and household_id = public.my_household_id()
    and source = 'recipe'
    and created_by = uid
    and resolution is null;
end;
$$;

revoke execute on function public.add_recipe_missing_to_shopping(text, text[]) from public, anon;
grant execute on function public.add_recipe_missing_to_shopping(text, text[]) to authenticated;
revoke execute on function public.undo_recipe_shopping(uuid[]) from public, anon;
grant execute on function public.undo_recipe_shopping(uuid[]) to authenticated;
