-- S12. 잘못 남긴 재료를 고치거나 지운다 (docs/slices.md, decisions.md D5·D8·D14)
-- 바뀌는 것:
--   - items 에 deleted_at, deleted_by 추가 (지우기는 행을 남기고 시각만 적는다, D11)
--   - item_events 표 (재료 상태 기록, D14). S12 는 edited·deleted 를 남긴다
--   - edit_item, delete_item 함수 (고치기·지우기 + 기록을 한 번에)
-- 권한:
--   - 같은 가구 구성원이면 누구나 언제든 고치고 지운다 (D5, D8)
--   - item_events 는 같은 가구만 읽는다. 직접 넣거나 고칠 수 없고 함수만 쓴다
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S9 를 먼저 적용)

alter table public.items
  add column deleted_at timestamptz,
  add column deleted_by uuid references auth.users (id),
  add constraint items_deleted_pair check ((deleted_at is null) = (deleted_by is null));

create table public.item_events (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id),
  type text not null check (type in ('created', 'decided', 'done', 'used_up', 'edited', 'deleted')),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index item_events_household_idx on public.item_events (household_id, created_at desc);
create index item_events_item_idx on public.item_events (item_id, created_at);

alter table public.item_events enable row level security;

create policy "item_events: 같은 가구만 읽기"
  on public.item_events for select to authenticated
  using (household_id = (select public.my_household_id()));

revoke all on public.item_events from anon;
revoke all on public.item_events from authenticated;
grant select on public.item_events to authenticated;

-- 재료 한 개의 기록용 모습. decide_pending 은 "결정이 필요해요"에 있던 재료인지 (D8: 지킬2 우회 확인)
create function public.item_snapshot(i public.items)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'name', i.name,
    'storage', i.storage,
    'expires_on', i.expires_on,
    'decision', i.decision,
    'decide_pending',
      i.decision is null and i.done_at is null and i.expires_on is not null
      and i.expires_on - 7 <= (now() at time zone 'Asia/Seoul')::date
  );
$$;

revoke execute on function public.item_snapshot(public.items) from public, anon;

-- 고치기: 이름·구분·유통기한 (유통기한 null = 기한 없음)
create function public.edit_item(
  p_item_id uuid,
  p_name text,
  p_storage text,
  p_expires_on date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  before_row public.items;
  after_row public.items;
  clean_name text := btrim(coalesce(p_name, ''));
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if char_length(clean_name) not between 1 and 50 then
    raise exception 'invalid_name';
  end if;
  if p_storage not in ('냉장', '냉동', '신선', '소스', '기타') then
    raise exception 'invalid_storage';
  end if;

  select * into before_row
  from public.items
  where id = p_item_id
    and household_id = public.my_household_id()
    and deleted_at is null
  for update;
  if not found then
    raise exception 'not_allowed';
  end if;

  update public.items
  set name = clean_name,
      storage = p_storage,
      expires_on = p_expires_on,
      updated_at = now()
  where id = p_item_id
  returning * into after_row;

  insert into public.item_events (item_id, household_id, user_id, type, detail)
  values (
    p_item_id,
    before_row.household_id,
    uid,
    'edited',
    jsonb_build_object('before', public.item_snapshot(before_row), 'after', public.item_snapshot(after_row))
  );
end;
$$;

-- 지우기: 행은 남기고 지운 시각·사람만 적는다
create function public.delete_item(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  before_row public.items;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into before_row
  from public.items
  where id = p_item_id
    and household_id = public.my_household_id()
    and deleted_at is null
  for update;
  if not found then
    raise exception 'not_allowed';
  end if;

  update public.items
  set deleted_at = now(),
      deleted_by = uid,
      updated_at = now()
  where id = p_item_id;

  insert into public.item_events (item_id, household_id, user_id, type, detail)
  values (
    p_item_id,
    before_row.household_id,
    uid,
    'deleted',
    jsonb_build_object('before', public.item_snapshot(before_row))
  );
end;
$$;

revoke execute on function public.edit_item(uuid, text, text, date) from public, anon;
grant execute on function public.edit_item(uuid, text, text, date) to authenticated;
revoke execute on function public.delete_item(uuid) from public, anon;
grant execute on function public.delete_item(uuid) to authenticated;
