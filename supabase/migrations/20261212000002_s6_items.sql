-- S6. 로그인하면 휴대폰에 있던 재료가 내 가구로 옮겨진다 (docs/slices.md)
-- 표: items
-- 권한(RLS):
--   - 같은 가구 구성원만 읽는다
--   - 내 가구에만, 남긴 사람 = 나 로만 넣는다 (household_id 는 서버가 정하고, DB가 한 번 더 확인)
--   - 바꾸기·지우기 규칙은 아직 없다 (S7에서 추가)
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다.
-- 먼저 20261212000001_s5_profiles_households.sql 이 적용돼 있어야 한다.

create table public.items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  -- 로그인 전에 휴대폰에서 만든 재료의 id. 같은 가구 안에서 하나만 (두 번 옮겨도 한 줄)
  local_id text,
  name text not null check (char_length(btrim(name)) between 1 and 50),
  storage text not null check (storage in ('냉장', '냉동', '신선', '소스', '기타')),
  -- 비어 있으면 "기한 없음"
  expires_on date,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  decision text check (decision in ('use', 'discard')),
  decided_by uuid references auth.users (id),
  decided_at timestamptz,
  -- "이번 주에 쓰기"로 정한 주의 일요일
  use_by date,
  done_at timestamptz,
  done_by uuid references auth.users (id),
  unique (household_id, local_id),
  -- 정했으면 누가·언제가 있어야 하고, "쓰기"면 일요일이 있어야 한다
  check ((decision is null) = (decided_at is null)),
  check (decision is distinct from 'use' or use_by is not null),
  check ((done_at is null) = (done_by is null))
);

create index items_household_idx on public.items (household_id) where done_at is null;

alter table public.items enable row level security;

create policy "items: 같은 가구만 읽기"
  on public.items for select to authenticated
  using (household_id = (select public.my_household_id()));

create policy "items: 내 가구에 내 이름으로만 넣기"
  on public.items for insert to authenticated
  with check (
    household_id = (select public.my_household_id())
    and created_by = (select auth.uid())
    and (decided_by is null or decided_by = (select auth.uid()))
    and (done_by is null or done_by = (select auth.uid()))
  );

revoke all on public.items from anon;
revoke all on public.items from authenticated;
grant select, insert on public.items to authenticated;
