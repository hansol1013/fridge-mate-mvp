-- S7. 로그인 뒤에는 남기기·정하기·끝내기가 서버에 저장된다 (docs/slices.md)
-- 새 표 없음. items 를 바꾸는 함수 2개를 추가한다.
-- 권한:
--   - 남기기: S6 의 insert 규칙 그대로 (내 가구에, 남긴 사람 = 나)
--   - 정하기·끝내기: 아래 함수로만 한다. items 를 직접 update 하는 권한은 주지 않는다.
--     함수가 "같은 가구 재료인지"를 확인하고, 누가 했는지(decided_by, done_by)는 로그인한 사람으로 적는다.
--   - 두 사람의 권한은 같다 (decisions.md D5)
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5, S6 을 먼저 적용)

-- "이번 주에 쓰기" / "버리기"로 정한다 (decisions.md D10). 유통기한은 바꾸지 않는다.
-- p_use_by: "쓰기"일 때 이번 주 일요일 (서버가 한국 날짜로 계산해 넘긴다)
create function public.decide_item(p_item_id uuid, p_decision text, p_use_by date)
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
  if p_decision not in ('use', 'discard') then
    raise exception 'bad_decision';
  end if;
  if p_decision = 'use' and p_use_by is null then
    raise exception 'use_by_required';
  end if;

  update public.items
  set decision = p_decision,
      decided_by = uid,
      decided_at = now(),
      use_by = case when p_decision = 'use' then p_use_by else null end,
      updated_at = now()
  where id = p_item_id
    and household_id = public.my_household_id()
    and decision is null
    and done_at is null;

  if not found then
    -- 다른 가구 재료이거나, 이미 정했거나 끝낸 재료
    raise exception 'not_allowed';
  end if;
end;
$$;

-- "꺼냈어요" / "버렸어요": 끝낸 시각을 적고 목록에서 숨긴다. 기록은 지우지 않는다 (decisions.md D11)
create function public.finish_item(p_item_id uuid)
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
  set done_at = now(),
      done_by = uid,
      updated_at = now()
  where id = p_item_id
    and household_id = public.my_household_id()
    and decision is not null
    and done_at is null;

  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

revoke execute on function public.decide_item(uuid, text, date) from public, anon;
grant execute on function public.decide_item(uuid, text, date) to authenticated;
revoke execute on function public.finish_item(uuid) from public, anon;
grant execute on function public.finish_item(uuid) to authenticated;
