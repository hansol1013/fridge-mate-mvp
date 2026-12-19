-- S14 레시피 목록 (slices.md S14, decisions.md D13·D17, docs/recipes.md)
-- 재료 사전 · 레시피 30개 · 레시피 재료. 서비스 전체가 같은 목록을 쓴다.
-- 권한: 로그인한 사람은 읽기만. 넣기·고치기는 운영자만 (Supabase 대시보드 / SQL Editor).

-- 1) 재료 사전: 재료 하나당 비슷한 이름(재고 이름에 들어 있으면 "있음")과 대체 재료
create table public.ingredients (
  key text primary key,                       -- 예: 돼지고기
  aliases text[] not null,                    -- 예: {돼지고기,돼지,삼겹,…}. 한 글자 이름은 쓰지 않는다
  substitutes text[] not null default '{}'    -- 대신 쓸 수 있는 재료 이름 (사전에 없으면 그 이름 그대로 맞춘다)
);

-- 2) 레시피
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                  -- R01 ~ R30 (주소에 쓴다)
  name text not null,
  category text not null check (category in ('찌개', '볶음', '덮밥', '찜')),
  sort smallint not null
);

-- 3) 레시피 재료 (재료 사전의 key 를 가리킨다)
create table public.recipe_ingredients (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  ingredient_key text not null references public.ingredients (key),
  position smallint not null,
  primary key (recipe_id, ingredient_key)
);

-- 권한: 로그인한 사람 모두 읽기만 (anon 은 아무것도 못 한다)
alter table public.ingredients enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;

revoke all on public.ingredients, public.recipes, public.recipe_ingredients from anon, authenticated;
grant select on public.ingredients, public.recipes, public.recipe_ingredients to authenticated;

create policy "로그인한 사람은 재료 사전을 읽는다" on public.ingredients
  for select to authenticated using (true);
create policy "로그인한 사람은 레시피를 읽는다" on public.recipes
  for select to authenticated using (true);
create policy "로그인한 사람은 레시피 재료를 읽는다" on public.recipe_ingredients
  for select to authenticated using (true);

-- 초기 데이터: docs/recipes.md (2026-12-12 확정)
-- 대체 재료 "없음"·"빼도 됨"과 기본 재료(고춧가루)는 넣지 않는다
insert into public.ingredients (key, aliases, substitutes) values
  ('돼지고기', '{돼지고기,돼지,삼겹,목살,앞다리,뒷다리,대패,항정}', '{소고기,닭고기}'),
  ('소고기',   '{소고기,쇠고기,차돌,우삼겹,양지,사태,등심,불고기용}', '{돼지고기}'),
  ('닭고기',   '{닭고기,닭다리,닭가슴살,닭안심,닭봉,닭날개,볶음탕용}', '{오리고기,돼지고기}'),
  ('오리고기', '{오리고기,훈제오리,오리}', '{돼지고기,닭고기}'),
  ('대파',     '{대파,쪽파,실파}', '{양파}'),
  ('다진마늘', '{다진마늘,마늘}', '{}'),
  ('청양고추', '{청양고추,풋고추,홍고추}', '{}'),
  ('양파',     '{양파}', '{대파}'),
  ('양배추',   '{양배추}', '{배추,숙주}'),
  ('김치',     '{김치,묵은지}', '{}'),
  ('두부',     '{두부,순두부}', '{}'),
  ('계란',     '{계란,달걀}', '{}'),
  ('감자',     '{감자}', '{애호박}'),
  ('당근',     '{당근}', '{}'),
  ('애호박',   '{애호박,주키니}', '{감자}'),
  ('무',       '{무,조선무}', '{감자}'),
  ('버섯',     '{버섯,표고,느타리,새송이,팽이,양송이}', '{양파}'),
  ('숙주',     '{숙주}', '{양배추,콩나물}'),
  ('부추',     '{부추}', '{대파}'),
  ('미역',     '{미역}', '{}'),
  ('떡',       '{떡볶이떡,가래떡,떡국떡}', '{}'),
  ('어묵',     '{어묵,오뎅}', '{소시지}'),
  ('소시지',   '{소시지,햄,스팸}', '{어묵}'),
  ('당면',     '{당면}', '{}'),
  ('카레가루', '{카레}', '{}'),
  ('춘장',     '{춘장,짜장}', '{}');

with r (code, name, category, sort, items) as (values
  ('R01', '김치찌개', '찌개', 1, '{김치,돼지고기,두부,대파,양파}'::text[]),
  ('R02', '된장찌개', '찌개', 2, '{애호박,두부,양파,감자,청양고추,다진마늘}'),
  ('R03', '순두부찌개', '찌개', 3, '{두부,돼지고기,계란,대파,다진마늘,청양고추}'),
  ('R04', '부대찌개', '찌개', 4, '{소시지,김치,두부,대파,양파}'),
  ('R05', '돼지고기 고추장찌개', '찌개', 5, '{돼지고기,감자,애호박,양파,대파,청양고추}'),
  ('R06', '닭볶음탕', '찌개', 6, '{닭고기,감자,당근,양파,대파,다진마늘}'),
  ('R07', '소고기무국', '찌개', 7, '{소고기,무,대파,다진마늘}'),
  ('R08', '소고기 미역국', '찌개', 8, '{소고기,미역,다진마늘}'),
  ('R09', '제육볶음', '볶음', 9, '{돼지고기,양파,양배추,대파,다진마늘,청양고추}'),
  ('R10', '대패삼겹 숙주볶음', '볶음', 10, '{돼지고기,숙주,대파,다진마늘}'),
  ('R11', '삼겹살 양배추볶음', '볶음', 11, '{돼지고기,양배추,대파,다진마늘}'),
  ('R12', '돼지고기 김치볶음', '볶음', 12, '{돼지고기,김치,양파,대파}'),
  ('R13', '닭갈비', '볶음', 13, '{닭고기,양배추,양파,대파,다진마늘}'),
  ('R14', '오리주물럭', '볶음', 14, '{오리고기,양파,양배추,대파,청양고추,다진마늘}'),
  ('R15', '훈제오리 부추볶음', '볶음', 15, '{오리고기,부추,양파}'),
  ('R16', '소불고기', '볶음', 16, '{소고기,양파,대파,당근,다진마늘}'),
  ('R17', '소고기 버섯볶음', '볶음', 17, '{소고기,버섯,양파,다진마늘}'),
  ('R18', '떡볶이', '볶음', 18, '{떡,어묵,양배추,대파}'),
  ('R19', '소고기덮밥(규동)', '덮밥', 19, '{소고기,양파,대파,계란}'),
  ('R20', '닭고기 계란덮밥(오야코동)', '덮밥', 20, '{닭고기,양파,계란,대파}'),
  ('R21', '대패삼겹 간장덮밥', '덮밥', 21, '{돼지고기,양파,대파,다진마늘}'),
  ('R22', '데리야끼 치킨덮밥', '덮밥', 22, '{닭고기,양파,대파,다진마늘}'),
  ('R23', '오리고기 덮밥', '덮밥', 23, '{오리고기,양파,부추,다진마늘}'),
  ('R24', '카레라이스', '덮밥', 24, '{돼지고기,감자,당근,양파,카레가루}'),
  ('R25', '짜장밥', '덮밥', 25, '{돼지고기,양배추,양파,감자,춘장}'),
  ('R26', '김치볶음밥', '덮밥', 26, '{김치,돼지고기,대파,계란}'),
  ('R27', '찜닭', '찜', 27, '{닭고기,감자,당근,양파,당면,다진마늘}'),
  ('R28', '마파두부', '찜', 28, '{두부,돼지고기,대파,다진마늘,청양고추}'),
  ('R29', '수육', '찜', 29, '{돼지고기,대파,양파,다진마늘}'),
  ('R30', '소고기 장조림', '찜', 30, '{소고기,계란,다진마늘,청양고추}')
),
inserted as (
  insert into public.recipes (code, name, category, sort)
  select code, name, category, sort from r
  returning id, code
)
insert into public.recipe_ingredients (recipe_id, ingredient_key, position)
select i.id, x.key, x.pos
from inserted i
join r on r.code = i.code
cross join lateral unnest(r.items) with ordinality as x(key, pos);
