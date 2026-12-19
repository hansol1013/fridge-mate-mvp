-- S11. 목록을 연 날이 기록된다 (docs/slices.md S11, decisions.md D14)
-- 바뀌는 것:
--   - list_views 표: 가구가 재고 목록(/)을 연 날 하나가 한 줄. (가구, 날짜) 둘을 묶어 유일하다.
--   - record_list_view 함수: "내 가구, 오늘(한국 날짜)"을 기록한다. 이미 있으면 아무것도 안 한다.
-- 권한:
--   - 같은 가구 구성원만 그 가구의 기록을 읽는다.
--   - 직접 넣고 고치고 지우는 것은 막고, 위 함수로만 추가한다. (다른 가구나 다른 날짜는 넣을 수 없다)
--   - 운영자는 Supabase 대시보드(Table Editor·SQL Editor)에서 전체를 본다.
-- 적용: Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S12, rls_hardening, S10 을 먼저 적용)

create table public.list_views (
  household_id uuid not null references public.households (id) on delete cascade,
  viewed_on date not null,
  primary key (household_id, viewed_on)
);

alter table public.list_views enable row level security;

-- 같은 가구 구성원만 읽는다 ("우리 집" 화면의 "이번 달 목록을 연 날")
create policy "list_views: 같은 가구만 읽기"
  on public.list_views for select to authenticated
  using (household_id = (select public.my_household_id()));

revoke all on public.list_views from anon;
revoke all on public.list_views from authenticated;
grant select on public.list_views to authenticated;

-- 기록: 로그인한 사람의 가구에 오늘(한국 날짜)을 하루 한 번만 남긴다
create function public.record_list_view()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hid uuid := public.my_household_id();
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if hid is null then
    raise exception 'no_household';
  end if;

  insert into public.list_views (household_id, viewed_on)
  values (hid, (now() at time zone 'Asia/Seoul')::date)
  on conflict (household_id, viewed_on) do nothing;
end;
$$;

revoke execute on function public.record_list_view() from public, anon;
grant execute on function public.record_list_view() to authenticated;
