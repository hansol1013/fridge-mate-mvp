-- S8. 가구 초대 링크를 만들어 복사한다 (docs/slices.md, decisions.md D4)
-- 표: household_invites
-- 권한(RLS):
--   - 그 가구 구성원만 초대 링크를 만들고 볼 수 있다
--   - 만료(7일 뒤)는 DB가 정한다. 만드는 사람이 날짜를 넣을 수 없다
--   - 링크를 받은 사람이 토큰으로 가구 이름을 보는 것과 들어가는 것은 S9 에서 함수로 만든다
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S7 을 먼저 적용)

create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  -- 추측할 수 없는 무작위 문자열 (서버가 만든다)
  token text not null unique check (char_length(token) >= 32),
  created_by uuid not null references auth.users (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

create index household_invites_household_idx on public.household_invites (household_id, created_at desc);

alter table public.household_invites enable row level security;

create policy "household_invites: 같은 가구만 읽기"
  on public.household_invites for select to authenticated
  using (household_id = (select public.my_household_id()));

create policy "household_invites: 같은 가구 구성원만 만들기"
  on public.household_invites for insert to authenticated
  with check (
    household_id = (select public.my_household_id())
    and created_by = (select auth.uid())
  );

revoke all on public.household_invites from anon;
revoke all on public.household_invites from authenticated;
grant select on public.household_invites to authenticated;
-- 넣을 수 있는 칸은 세 개뿐. expires_at·created_at 은 DB 기본값으로만 정해진다
grant insert (household_id, token, created_by) on public.household_invites to authenticated;
