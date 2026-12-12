-- S5. 이메일 로그인 링크로 로그인한다 (docs/slices.md)
-- 표: profiles, households, household_members
-- 권한(RLS):
--   - 가구는 로그인한 사람만, 가구가 없을 때만 만든다 (create_household 함수로만)
--   - 가구·구성원 정보는 그 가구 구성원만 본다
--   - 이름은 본인만 바꾼다. 같은 가구 구성원의 이름은 읽을 수 있다
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다.

-- 1) 표 ------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 30),
  last_storage text
    check (last_storage in ('냉장', '냉동', '신선', '소스', '기타')),
  created_at timestamptz not null default now()
);

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  -- 한 사람은 가구 하나 (decisions.md D3)
  user_id uuid not null unique references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

-- 2) 내 가구 id (권한 규칙 안에서 쓴다) ------------------------------
-- security definer: 권한 규칙이 자기 자신을 다시 부르는 문제(무한 반복)를 막는다.

create function public.my_household_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select household_id
  from public.household_members
  where user_id = auth.uid()
$$;

-- 3) 행 단위 접근 규칙 (RLS) ----------------------------------------

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;

-- profiles: 내 것 + 같은 가구 구성원의 이름을 읽는다
create policy "profiles: 나와 같은 가구 구성원 읽기"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (
      select user_id from public.household_members
      where household_id = (select public.my_household_id())
    )
  );

-- profiles: 본인 것만 만들고 바꾼다
create policy "profiles: 본인만 만들기"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles: 본인만 바꾸기"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- households: 내 가구만 읽는다. 만들기는 create_household 함수로만 (직접 insert 규칙 없음)
create policy "households: 구성원만 읽기"
  on public.households for select to authenticated
  using (id = (select public.my_household_id()));

-- household_members: 내 가구의 구성원만 읽는다. 넣기는 함수로만
create policy "household_members: 같은 가구만 읽기"
  on public.household_members for select to authenticated
  using (household_id = (select public.my_household_id()));

-- 4) 표 사용 권한 (로그인 안 한 사람은 아무것도 못 한다) ------------

revoke all on public.profiles, public.households, public.household_members from anon;
revoke all on public.profiles, public.households, public.household_members from authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.households to authenticated;
grant select on public.household_members to authenticated;

-- 5) 이름 저장 + 가구 만들기 + 나를 구성원으로 추가를 한 번에 --------

create function public.create_household(p_display_name text, p_household_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  new_household_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if btrim(coalesce(p_display_name, '')) = '' or btrim(coalesce(p_household_name, '')) = '' then
    raise exception 'empty_name';
  end if;
  -- 가구가 없을 때만 만든다
  if exists (select 1 from public.household_members where user_id = uid) then
    raise exception 'already_in_household';
  end if;

  insert into public.profiles (id, display_name)
  values (uid, btrim(p_display_name))
  on conflict (id) do update set display_name = excluded.display_name;

  insert into public.households (name)
  values (btrim(p_household_name))
  returning id into new_household_id;

  -- user_id 가 유일해서, 두 번 동시에 눌러도 가구는 하나만 남는다
  insert into public.household_members (household_id, user_id)
  values (new_household_id, uid);

  return new_household_id;
end;
$$;

revoke execute on function public.my_household_id() from public, anon;
grant execute on function public.my_household_id() to authenticated;
revoke execute on function public.create_household(text, text) from public, anon;
grant execute on function public.create_household(text, text) to authenticated;
