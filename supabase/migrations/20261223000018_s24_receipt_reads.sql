-- S24. 영수증 읽기: 동의, 하루 횟수, 한 달 요금 한도 (docs/slices.md S24, docs/15_receipt-prd.md R8·R9)
-- 바뀌는 것: 표 두 개와 함수 다섯 개를 더한다. 이미 있는 표와 재료는 바꾸지 않는다.
--   - receipt_consents 표: 사진을 해외 AI 회사로 보내는 데 동의한 사람과 때 (사람마다 한 줄)
--   - receipt_reads 표: 읽을 때마다 한 줄. 누가 언제 읽었고 얼마 들었는지만 적는다. 사진·물건 이름·가격·가게는 적지 않는다
--   - agree_receipt: 동의하기
--   - receipt_status: 지금 읽을 수 있는지 (동의했나, 오늘 횟수, 이번 달 한도)
--   - start_receipt_read: 읽기 시작. 한도를 확인하고, 한 번에 들 수 있는 가장 큰 요금을 먼저 잡아 둔다
--   - finish_receipt_read: 끝나면 실제 요금으로 고친다
--   - receipt_block: 위 함수들이 안에서 쓰는 한도 확인
-- 한도 (2026-12-23 사용자): 서비스 전체 한 달 5,000원 · 가구마다 하루 5장 [가정]. 날짜는 한국 시간
-- 권한: 로그인하고 가구가 있는 사람만. 표는 직접 읽거나 쓸 수 없고 함수만 쓴다.
--   start·finish 는 서버의 관리자 키만 부른다. 사진 없이 시작만 되풀이해 한 달 한도를 써 버리지 못하게 한다.
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다.

create table public.receipt_consents (
  user_id uuid primary key references auth.users (id) on delete cascade,
  version smallint not null, -- 보내는 회사나 정보가 바뀌면 올려서 다시 묻는다
  agreed_at timestamptz not null default now()
);

create table public.receipt_reads (
  id uuid primary key default gen_random_uuid(),
  -- 가구나 계정이 지워져도 이번 달 요금은 남아야 해서 줄은 두고 누구인지만 지운다
  household_id uuid references public.households (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  read_on date not null,
  counted boolean not null default true, -- 우리 쪽 문제로 실패하면 false (하루 횟수에서 빼지 않는다)
  cost_won numeric(8, 2) not null check (cost_won >= 0),
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index receipt_reads_read_on_idx on public.receipt_reads (read_on);

alter table public.receipt_consents enable row level security;
alter table public.receipt_reads enable row level security;
revoke all on public.receipt_consents from anon, authenticated;
revoke all on public.receipt_reads from anon, authenticated;

-- 막힌 까닭: 'day' 오늘 횟수를 다 씀 · 'tries' 실패가 되풀이되어 오늘은 멈춤 · 'month' 이번 달 한도 · null 읽을 수 있음
create function public.receipt_block(p_user uuid, p_household uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  used int;
  tried int;
  spent numeric;
begin
  -- 가구를 옮기거나 새로 만들어도 횟수가 새로 생기지 않게 지금 가족이 다른 가구에서 읽은 것도 센다
  select count(*) filter (where counted), count(*) into used, tried
  from public.receipt_reads
  where read_on = today
    and (
      household_id = p_household
      or user_id = p_user
      or user_id in (select m.user_id from public.household_members m where m.household_id = p_household)
    );
  if used >= 5 then
    return 'day';
  end if;
  -- 실패가 되풀이되어도 하루 20번에서 멈춘다
  if tried >= 20 then
    return 'tries';
  end if;

  select coalesce(sum(cost_won), 0) into spent
  from public.receipt_reads
  where read_on >= date_trunc('month', today)::date;
  -- 130원: 한 번에 들 수 있는 가장 큰 요금 (아래 start_receipt_read, lib/receipt-read.ts 와 같은 값)
  if spent + 130 > 5000 then
    return 'month';
  end if;
  return null;
end;
$$;

create function public.agree_receipt()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  insert into public.receipt_consents (user_id, version)
  values (auth.uid(), 1)
  on conflict (user_id) do update set version = excluded.version, agreed_at = now();
end;
$$;

create function public.receipt_status()
returns jsonb
language plpgsql
stable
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
  return jsonb_build_object(
    'agreed', exists (select 1 from public.receipt_consents c where c.user_id = uid and c.version = 1),
    'block', public.receipt_block(uid, hid)
  );
end;
$$;

-- 돌려주는 값: {"id": 읽기 번호} 또는 {"block": "household" | "consent" | "day" | "tries" | "month"}
-- p_user: 서버가 로그인 쿠키로 확인한 사람
create function public.start_receipt_read(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  hid uuid;
  why text;
  new_id uuid;
begin
  select m.household_id into hid from public.household_members m where m.user_id = p_user;
  if hid is null then
    return jsonb_build_object('block', 'household');
  end if;
  if not exists (select 1 from public.receipt_consents c where c.user_id = p_user and c.version = 1) then
    return jsonb_build_object('block', 'consent');
  end if;

  -- 여러 사람이 동시에 눌러도 한 명씩 세게 한다
  perform pg_advisory_xact_lock(hashtext('receipt_reads'));
  why := public.receipt_block(p_user, hid);
  if why is not null then
    return jsonb_build_object('block', why);
  end if;

  insert into public.receipt_reads (household_id, user_id, read_on, cost_won)
  values (hid, p_user, (now() at time zone 'Asia/Seoul')::date, 130)
  returning id into new_id;
  return jsonb_build_object('id', new_id);
end;
$$;

-- p_cost 가 null 이면 얼마 들었는지 모르는 것(시간 초과 등)이라 잡아 둔 요금을 그대로 둔다
create function public.finish_receipt_read(p_id uuid, p_cost numeric, p_counted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.receipt_reads
  set cost_won = coalesce(p_cost, cost_won), counted = p_counted, finished_at = now()
  where id = p_id and finished_at is null;
end;
$$;

revoke execute on function public.receipt_block(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.agree_receipt() from public, anon;
grant execute on function public.agree_receipt() to authenticated;
revoke execute on function public.receipt_status() from public, anon;
grant execute on function public.receipt_status() to authenticated;
revoke execute on function public.start_receipt_read(uuid) from public, anon, authenticated;
grant execute on function public.start_receipt_read(uuid) to service_role;
revoke execute on function public.finish_receipt_read(uuid, numeric, boolean) from public, anon, authenticated;
grant execute on function public.finish_receipt_read(uuid, numeric, boolean) to service_role;
