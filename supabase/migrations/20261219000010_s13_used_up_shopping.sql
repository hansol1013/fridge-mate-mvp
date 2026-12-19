-- S13. 다 쓴 재료를 "다 썼어요"로 표시한다 (docs/slices.md, decisions.md D11·D16)
-- 바뀌는 것:
--   1) items 에 used_up_at, used_up_by 추가 (다 쓴 재료는 행을 남기고 시각만 적는다, D11)
--   2) shopping_items 표 (가구의 "살 것" 목록, D16)
--   3) 함수
--      - use_up_item: 다 썼어요 = 다 쓴 시각 + 살 것 추가(source=used_up) + 기록(item_events used_up)을 한 번에
--      - undo_use_up_item: 다 썼어요 되돌리기 (토스트 "되돌리기")
--      - undecide_item: "이번 주에 쓰기"로 정한 결과 되돌리기 (재료 시트)
-- 권한:
--   - 같은 가구 구성원 누구나 누를 수 있고 같은 살 것 목록을 본다 (D5)
--   - shopping_items 는 같은 가구만 읽는다. 직접 넣거나 고칠 수 없고 함수만 쓴다
--     (S18·S19 에서 검색·레시피로 담기, 산 재료 처리 함수를 더한다)
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S12·S11 을 먼저 적용)

-- 1) items: 다 쓴 시각·사람 -------------------------------------------------

alter table public.items
  add column used_up_at timestamptz,
  add column used_up_by uuid references auth.users (id),
  add constraint items_used_up_pair check ((used_up_at is null) = (used_up_by is null));

-- 2) shopping_items -----------------------------------------------------------

create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 50),
  storage text not null check (storage in ('냉장', '냉동', '신선', '소스', '기타')),
  -- 담긴 이유: 다 썼어요 · 검색 · 레시피 (2026-12-15)
  source text not null check (source in ('used_up', 'search', 'recipe')),
  -- 다 썼어요로 담겼으면 그 재료
  from_item_id uuid references public.items (id) on delete set null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  -- 산 것(bought) · 뺀 것(skipped) · 비어 있으면 아직 살 것 (S19)
  resolution text check (resolution in ('bought', 'skipped')),
  resolved_by uuid references auth.users (id),
  resolved_at timestamptz,
  check ((resolution is null) = (resolved_at is null)),
  check ((resolution is null) = (resolved_by is null))
);

create index shopping_items_open_idx on public.shopping_items (household_id, created_at)
  where resolution is null;

alter table public.shopping_items enable row level security;

create policy "shopping_items: 같은 가구만 읽기"
  on public.shopping_items for select to authenticated
  using (household_id = (select public.my_household_id()));

revoke all on public.shopping_items from anon;
revoke all on public.shopping_items from authenticated;
grant select on public.shopping_items to authenticated;

-- 3) 함수 ------------------------------------------------------------------------

-- 다 썼어요: 냉장고에 있는 재료(안 끝냄·안 지움·안 다 씀)만. 새 살 것 id 를 돌려준다
create function public.use_up_item(p_item_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  before_row public.items;
  new_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into before_row
  from public.items
  where id = p_item_id
    and household_id = public.my_household_id()
    and deleted_at is null
    and done_at is null
    and used_up_at is null
  for update;
  if not found then
    raise exception 'not_allowed';
  end if;

  update public.items
  set used_up_at = now(),
      used_up_by = uid,
      updated_at = now()
  where id = p_item_id;

  insert into public.shopping_items (household_id, name, storage, source, from_item_id, created_by)
  values (before_row.household_id, before_row.name, before_row.storage, 'used_up', p_item_id, uid)
  returning id into new_id;

  insert into public.item_events (item_id, household_id, user_id, type, detail)
  values (
    p_item_id,
    before_row.household_id,
    uid,
    'used_up',
    jsonb_build_object('before', public.item_snapshot(before_row), 'shopping_item_id', new_id)
  );

  return new_id;
end;
$$;

-- 다 썼어요 되돌리기: 잘못 누른 것을 없던 일로 한다 [가정]
--   재료를 냉장고로 돌리고, 그때 담긴 살 것(아직 안 산 것)과 used_up 기록을 지운다.
--   같은 가구 구성원 누구나 (D5)
create function public.undo_use_up_item(p_item_id uuid)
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

  update public.items
  set used_up_at = null,
      used_up_by = null,
      updated_at = now()
  where id = p_item_id
    and household_id = hid
    and used_up_at is not null;
  if not found then
    raise exception 'not_allowed';
  end if;

  delete from public.shopping_items
  where household_id = hid
    and from_item_id = p_item_id
    and source = 'used_up'
    and resolution is null;

  delete from public.item_events
  where household_id = hid
    and item_id = p_item_id
    and type = 'used_up';
end;
$$;

-- "이번 주에 쓰기"로 정한 결과 되돌리기 (재료 시트, decisions.md D10 2026-12-15)
create function public.undecide_item(p_item_id uuid)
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

  update public.items
  set decision = null,
      decided_by = null,
      decided_at = null,
      use_by = null,
      updated_at = now()
  where id = p_item_id
    and household_id = public.my_household_id()
    and decision = 'use'
    and done_at is null
    and used_up_at is null
    and deleted_at is null;
  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

revoke execute on function public.use_up_item(uuid) from public, anon;
grant execute on function public.use_up_item(uuid) to authenticated;
revoke execute on function public.undo_use_up_item(uuid) from public, anon;
grant execute on function public.undo_use_up_item(uuid) to authenticated;
revoke execute on function public.undecide_item(uuid) from public, anon;
grant execute on function public.undecide_item(uuid) to authenticated;

-- 다 쓴 재료는 정하기·끝내기·고치기에서도 빠지게 기존 함수의 조건은 그대로 두고,
-- 화면(냉장고·결정할 재료)에서 used_up_at 이 있는 재료를 불러오지 않는다.
