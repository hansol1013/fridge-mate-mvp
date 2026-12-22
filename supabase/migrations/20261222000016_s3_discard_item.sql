-- S3·S13. 재료를 "버렸어요"로 치운다 (docs/slices.md S3·S13, decisions.md "2026-12-19 쓰기 단계 없앰")
-- 바뀌는 것: 함수 두 개를 더한다. 표와 이미 있는 재료는 바꾸지 않는다.
--   - discard_item: 버렸어요 = 버린 시각을 적어 냉장고에서 뺀다 (기록은 남김, 살 것에는 안 담김)
--   - undo_discard_item: 버렸어요 되돌리기 (토스트 "되돌리기")
-- 예전 함수(decide_item, finish_item, undecide_item)는 새 앱이 쓰지 않는다. 지우는 것은 예전 "쓰기" 기록 정리 때 한다.
-- 권한: 같은 가구 구성원 누구나 (D5)
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S13 을 먼저 적용)

create function public.discard_item(p_item_id uuid)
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

  -- 예전에 "쓰기"나 "버리기"로 정해 둔 재료도 버릴 수 있다
  update public.items
  set decision = 'discard',
      decided_by = uid,
      decided_at = now(),
      use_by = null,
      done_at = now(),
      done_by = uid,
      updated_at = now()
  where id = p_item_id
    and household_id = public.my_household_id()
    and deleted_at is null
    and done_at is null
    and used_up_at is null;
  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

create function public.undo_discard_item(p_item_id uuid)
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
      done_at = null,
      done_by = null,
      updated_at = now()
  where id = p_item_id
    and household_id = public.my_household_id()
    and decision = 'discard'
    and done_at is not null
    and deleted_at is null;
  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

revoke execute on function public.discard_item(uuid) from public, anon;
grant execute on function public.discard_item(uuid) to authenticated;
revoke execute on function public.undo_discard_item(uuid) from public, anon;
grant execute on function public.undo_discard_item(uuid) to authenticated;
