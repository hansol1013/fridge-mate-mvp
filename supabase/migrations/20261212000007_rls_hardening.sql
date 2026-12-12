-- RLS 점검 뒤 조이기 (2026-12-12)
-- RLS 는 그대로 켜 두고, 넣고 바꿀 수 있는 칸과 값을 좁힌다.
-- 근거:
--   - PRD 5장 핵심 지표(7일 안에 고른 비율)는 items 의 시각 기록(created_at, decided_at, done_at)으로 계산한다 (D14).
--     그래서 시각과 "누가 했는지"를 앱 화면 밖에서 마음대로 넣을 수 없어야 한다.
--   - 같은 가구 구성원의 권한은 같다 (D5). 이 파일은 가구 사이, 사람 사이의 경계만 조인다.
--   - 지우기는 delete_item 함수로만, 기록과 함께 한다 (D8, D11).
-- 바뀌는 것:
--   1) items: 직접 넣을 때 지운 표시(deleted_at, deleted_by)·updated_at·id 를 넣을 수 없다.
--      시각은 미래일 수 없고, "정함"·"끝냄"은 한 사람(나)과 짝이 맞아야 한다.
--   2) profiles: 직접 넣고 바꿀 수 있는 칸을 이름·마지막 구분으로만 좁힌다.
--   3) item_snapshot: 기록용 내부 함수라 앱에서 직접 부를 수 없게 한다.
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한다. (S5~S12 를 먼저 적용)

-- 1) items ----------------------------------------------------------------

-- 칸 단위 권한: 앱이 쓰는 칸만 (재료 남기기 S7, 휴대폰 재료 옮기기 S6)
revoke insert on public.items from authenticated;
grant insert (
  household_id, local_id, name, storage, expires_on,
  created_by, created_at,
  decision, decided_by, decided_at, use_by,
  done_at, done_by
) on public.items to authenticated;

drop policy "items: 내 가구에 내 이름으로만 넣기" on public.items;

create policy "items: 내 가구에 내 이름으로만 넣기"
  on public.items for insert to authenticated
  with check (
    household_id = (select public.my_household_id())
    and created_by = (select auth.uid())
    -- 지운 재료로 넣을 수 없다 (지우기는 delete_item 함수로만)
    and deleted_at is null
    and deleted_by is null
    -- 정했으면 정한 사람은 나, 안 정했으면 비어 있다
    and (decision is null) = (decided_by is null)
    and (decided_by is null or decided_by = (select auth.uid()))
    -- 끝냈으면 끝낸 사람은 나, 그리고 먼저 정한 재료여야 한다
    and (done_by is null or done_by = (select auth.uid()))
    and (done_at is null or decision is not null)
    -- 시각은 미래일 수 없다 (휴대폰 시계 차이로 5분까지는 둔다)
    and created_at <= now() + interval '5 minutes'
    and (decided_at is null or decided_at <= now() + interval '5 minutes')
    and (done_at is null or done_at <= now() + interval '5 minutes')
  );

-- 2) profiles -------------------------------------------------------------

revoke insert, update on public.profiles from authenticated;
grant insert (id, display_name, last_storage) on public.profiles to authenticated;
grant update (display_name, last_storage) on public.profiles to authenticated;

-- 3) item_snapshot --------------------------------------------------------

revoke execute on function public.item_snapshot(public.items) from authenticated;
