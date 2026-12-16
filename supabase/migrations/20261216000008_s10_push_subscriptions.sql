-- S10. 홈 화면에 추가하고 알림을 허용한다 (docs/slices.md S10, decisions.md D15)
-- 바뀌는 것:
--   - push_subscriptions 표: 알림을 받을 기기(브라우저) 하나가 한 줄. endpoint 는 유일하다.
--   - save_push_subscription, delete_push_subscription 함수: 저장·삭제는 이 함수로만 한다.
-- 권한:
--   - 본인 구독만 읽고, 저장하고, 지운다. 다른 사람(같은 가구 포함)의 구독은 읽을 수 없다.
--   - 알림 보내기(S15)는 서버의 관리자 키로 읽는다. 앱 사용자는 남의 구독을 볼 수 없다.
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S12, rls_hardening 을 먼저 적용)

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 100),
  created_at timestamptz not null default now()
);

create index push_subscriptions_household_idx on public.push_subscriptions (household_id);

alter table public.push_subscriptions enable row level security;

-- 내 구독만 읽는다 (화면에서 "알림을 받을 수 있어요" 확인용)
create policy "push_subscriptions: 내 것만 읽기"
  on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));

-- 직접 넣고 고치고 지우는 것은 막고, 아래 함수만 쓴다
revoke all on public.push_subscriptions from anon;
revoke all on public.push_subscriptions from authenticated;
grant select on public.push_subscriptions to authenticated;

-- 저장: 같은 기기(endpoint)가 다시 오면 지금 로그인한 사람의 것으로 바꾼다.
-- (한 휴대폰에서 다른 사람으로 로그인한 경우, 앞 사람에게 알림이 가지 않게)
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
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
  if hid is null then
    raise exception 'no_household';
  end if;

  insert into public.push_subscriptions (user_id, household_id, endpoint, p256dh, auth)
  values (uid, hid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        household_id = excluded.household_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        created_at = now();
end;
$$;

-- 삭제: 내 구독만 지운다
create function public.delete_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  delete from public.push_subscriptions
  where endpoint = p_endpoint
    and user_id = auth.uid();
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
revoke execute on function public.delete_push_subscription(text) from public, anon;
grant execute on function public.delete_push_subscription(text) to authenticated;
