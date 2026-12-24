> **디자인 문서** — 2026-12-17에 디자인 하네스(`uxui-design-harness/work/fridge-mate/`)에서 옮겼다. 서비스 기준 문서는 `04_prd.md` · `decisions.md` · `slices.md`이고, 서로 다르면 그쪽을 따른다. 디자인 문서: 05 디자인 PRD · 06 화면 구조 · 07 디자인 규칙 · 08 디자인 값(tokens) · 09 Figma 기록 · 10 레퍼런스.

# 디자인 규칙 — 프리지메이트 (fridge-mate)

- 작성일: 2026-12-15 · 상태: 승인 (2026-12-15)
- 출처: **기존 디자인 시스템** — 저장소 `app/globals.css`(원본: Figma Design-System > Faundation)의 색·글꼴·글자 스타일·라운드·그림자 값을 그대로 옮김 (사용자, "현행 토큰 그대로 + 빠진 것만 보충"). 표에서 **(보충)** 표시가 붙은 값만 이번에 새로 정했다. 스타일안 고르기는 하지 않음.
- 접근성 기준: WCAG 2.1 AA (사용자) · 값은 `08_design-tokens.json`과 같다
- 참고: 2단계 R-3 토스의 "한 화면 한 일 · 큰 제목 · 말하듯 쓴 문구"는 구조·문구에만 쓰고 토스 색·컴포넌트 원형은 쓰지 않는다.

## 1. 디자인 원칙
1. **고르고, 한 번에 남긴다** — 리뉴얼 목표 "입력을 더 빠르게"(PRD 2절, 남기기 10초 이하). 탭 수를 줄이고 하단 고정 버튼 하나로 끝낸다. 입력은 이름·구분·유통기한 3칸뿐(지킬 것 ①).
2. **결정할 재료가 먼저 보인다** — 핵심 지표 "7일 안에 결정 80%"(PRD 2절). 결정이 필요한 재료는 화면 맨 위, 가장 큰 글자로, 고르기 전까지 사라지지 않는다(지킬 것 ②).
3. **가족 누구나 바로 안다** — 가끔 쓰는 가족(SC-5)도 설명 없이 쓴다. 한 화면에 큰 버튼 두 개 이하, 말하듯 쓴 문구, 색만으로 뜻을 전하지 않는다.

## 2. 색
### 팔레트 (원시 값 · 디자인 시스템 그대로)
| 이름 | HEX | 이름 | HEX |
|---|---|---|---|
| primary-50 | #e3f3ff | gray-0 | #ffffff |
| primary-100 | #bcdfff | gray-50 | #f7f7fb |
| primary-200 | #8eccff | gray-100 | #f2f2f6 |
| primary-300 | #59b7ff | gray-200 | #e5e5e9 |
| primary-400 | #2ea6ff | gray-300 | #c3c3c6 |
| primary-500 | #0095ff | gray-400 | #a4a4a8 |
| primary-600 | #2186ff | gray-500 | #7b7b7e |
| primary-700 | #2c72ff (브랜드) | gray-600 | #66666a |
| primary-800 | #325fec | gray-700 | #47474a |
| primary-900 | #383bcc | gray-800 | #262629 |
| system-red | #eb003b | gray-900 | #17171a |
| system-yellow | #ffb724 | gray-1000 | #000000 |
| system-green | #008a1e | icon-gray-900 | #17191a (디자인 시스템 아이콘 원값) |
| system-blue | #2768ff | | |

- secondary(남색) 계열은 디자인 시스템에 있지만 현행 화면처럼 쓰지 않는다.
- 어두운 테마 없음 (디자인 시스템이 밝은 테마 하나뿐).

### 역할 토큰
대비는 WCAG 2.1 상대 휘도로 계산한 값. 기준: 본문 4.5:1, 큰 글자(24px 이상, 또는 18.66px 이상 굵게)·아이콘·포커스 3:1. 버튼 글자(label-l·label-m)는 큰 글자가 아니라 4.5:1을 맞춘다.

| 토큰 | 값(팔레트) | 용도 | 대비 (대상 배경) |
|---|---|---|---|
| color.primary | primary-800 #325fec | 1순위 버튼 바탕, 선택된 탭 아이콘·글자, 링크 | 5.27:1 (surface) · 4.93:1 (surface-subtle) |
| color.primary-pressed | primary-900 #383bcc | 1순위 버튼 누름·hover | on-primary 7.88:1 |
| color.on-primary | gray-0 #ffffff | primary 위 글자·아이콘 | 5.27:1 (primary) |
| color.primary-tonal | primary-50 #e3f3ff | 2순위 버튼·선택된 타일 바탕 | — |
| color.primary-tonal-pressed | primary-100 #bcdfff | 2순위 버튼 누름 바탕 | 그 위 글자는 on-primary-tonal-pressed |
| color.on-primary-tonal | primary-800 #325fec | tonal 위 글자 | 4.65:1 (primary-tonal) — primary-tonal-pressed 위에서는 3.80:1이라 쓰지 않음 |
| color.on-primary-tonal-pressed **(보충)** | primary-900 #383bcc | 2순위 버튼 누름 때 글자 | 5.68:1 (primary-tonal-pressed) |
| color.focus | primary-700 #2c72ff | 포커스 테두리 2px | 4.24:1 (surface, 3:1 기준) |
| color.background | gray-0 #ffffff | 화면 바탕 | — |
| color.background-wide | gray-100 #f2f2f6 | 768px 이상에서 가운데 화면 바깥 | — |
| color.surface | gray-0 #ffffff | 카드·시트·모달 | — |
| color.surface-subtle | gray-50 #f7f7fb | 구역 바탕, 초대 링크 상자, 안내 카드 | — |
| color.surface-muted | gray-100 #f2f2f6 | 검색칸 바탕, 꼬리표, 로딩 자리 | — |
| color.surface-inverse | gray-900 #17171a | 토스트 바탕 | — |
| color.overlay **(보충)** | gray-900 40% rgba(23,23,26,0.4) | 바텀시트·모달 뒤 어둡게 | — |
| color.text.primary | gray-900 #17171a | 본문·제목 | 17.89:1 (surface) · 16.74:1 (surface-subtle) · 16.02:1 (surface-muted) |
| color.text.secondary | gray-700 #47474a | 보조 글자 (남긴 사람·담긴 이유·도움말) | 9.26:1 (surface) · 8.29:1 (surface-muted) |
| color.text.disabled | gray-400 #a4a4a8 | 비활성 글자 | 2.48:1 (비활성은 기준 예외) |
| color.text.on-inverse | gray-0 #ffffff | 토스트 글자 | 17.89:1 (surface-inverse) |
| color.border | gray-200 #e5e5e9 | 카드·목록 구분선 (장식) | 1.26:1 (장식이라 기준 없음) |
| color.border-subtle | gray-100 #f2f2f6 | 목록 행 사이 선 | — |
| color.border-strong | gray-300 #c3c3c6 | 입력칸·체크박스·보조 버튼 테두리, 스위치 꺼짐 | 1.76:1 — **AA 예외 (사용자 결정)**, 보완은 아래 |
| color.border-selected | gray-900 #17171a | 선택된 칩 | 17.89:1 |
| color.icon.default | gray-700 #47474a | 아이콘 | 9.26:1 |
| color.icon.strong | icon-gray-900 #17191a | 헤더 아이콘 | 17.64:1 |
| color.icon.disabled | gray-400 #a4a4a8 | 비활성 아이콘, 빈 화면 그림 | 2.48:1 (비활성·장식) |
| color.icon.active | primary-800 #325fec | 선택된 탭 아이콘 | 5.27:1 |
| color.icon.on-primary | gray-0 #ffffff | 가운데 남기기 버튼 + | 5.27:1 |
| color.state.success | system-green #008a1e | 성공 표시 | 4.51:1 (surface) |
| color.state.warning | system-yellow #ffb724 | 주의 바탕·표시 (글자색 금지) | 그 위 text.primary 10.27:1 |
| color.state.error | system-red #eb003b | 오류 문구·기한 지남·위험 버튼 | 4.57:1 (surface) · danger 버튼 흰 글자 4.57:1 — surface에서만 글자로 쓴다 (surface-subtle 4.28:1, primary-tonal 4.03:1은 미달) |
| color.state.info | system-blue #2768ff | 정보 표시 | 4.66:1 (surface) |

**쓰지 않는 조합 (AA 미달)**
- gray-500 #7b7b7e 글자 (4.22:1): 글자에 쓰지 않는다. 보조 글자는 text.secondary.
- primary-700 #2c72ff 글자 (4.24:1): 포커스 테두리에만.
- state.error 글자를 surface-subtle·primary-tonal 위에 (4.28 · 4.03:1).

**AA 예외 — 입력칸 테두리 (사용자, 2026-12-15)**
- 입력칸·체크박스·스위치 꺼짐 테두리 border-strong는 1.76:1로 3:1에 못 미친다. 현행 그대로 둔다.
- 보완: 입력칸 이름(field label)을 항상 칸 위에 보이게 둔다(placeholder만으로 쓰지 않음) · 포커스 때 color.focus 테두리 + primary-100 2px 링 · 체크박스는 체크되면 primary 바탕 · 스위치는 옆에 켜짐/꺼짐 글자.

**랜딩 예외 (사용자, 2026-12-24에 다시 정함)** — 처음 오는 사람용 랜딩(`/intro`)에만 적용. 칸별 문구·크기·움직임은 `12_landing-storyboard.md`
- 위 막대: 높이 80(space-20), 휴대폰 64(spacing-header). 휴대폰 폭에는 아래 고정 [시작하기]도 둔다.
- 첫 화면: 가운데 정렬. 둥근 무대(rounded-24) 안에 연한 파랑 빛(primary-50·100, 둥근 방사형)이 번진다. 빛 번짐은 web-design-ban-list 금지 항목이지만, 첫 화면 배경 빛과 마지막 칸 냉장고 뒤 노란 빛만 사용자 요청으로 예외. 넓은 PC에서는 스크롤에 맞춰 장면이 바뀌고, 휴대폰·낮은 창·움직임 줄이기에서는 멈춘 장면이다. "SCROLL" 글자 + 마우스 모양은 스크롤 장면이 있을 때만.
- 칸 제목 위에는 아이콘 + 작은 글씨(label-l)를 둔다. 첫 화면만 빼고.
- 강조색: 칸 제목 둘째 줄과 작은 글씨에 밝은 곳 primary-800, 어두운 곳 primary-200.
- 숫자 칸 카드 (2026-12-24): 흰색에서 아래로 연한 색이 번진다. primary-50 · tint-peach #fdeee6 · tint-green #eaf6e1 · tint-pink #fde9ec · tint-yellow #fff5d9 · tint-orange #ffeedd. 큰 숫자는 text-stat 72(휴대폰 hero 56), 앱 아이콘 그림자는 shadow-app-icon. 모두 이 칸에만 쓴다.
- 저절로 흐르는 카드에는 멈춤 버튼을 둔다.
- 어두운 칸: 바탕 gray-900, 카드 gray-800, 글자 font-w-gray-0 · font-w-gray-300 (요리와 장보기, 마지막 칸).
- 기능 카드: rounded-24, 밝은 칸 gray-50 한 색. 휴대폰 그림은 카드 아래 끝에서 잘린다.
- 마지막 칸 냉장고 그림의 안쪽 따뜻한 흰색과 불빛 노랑은 그림에만 쓰는 색이라 토큰으로 만들지 않는다.
- 움직임: 숫자 카드 1초에 47px · 영수증 줄 300ms · 재료 버튼 1.2초 간격 · 카드 넘김 300ms · 냉장고 불 600ms. 화면에 보일 때만 움직인다. 스크롤 움직임은 `12_landing-storyboard.md` 9장.
- [시작하기]는 첫 화면과 마지막 칸만 PC에서 h-14·tutie-3로 한 단계 크게.

## 3. 타이포
- 폰트: Pretendard (SIL Open Font License, 무료) — 현행 `app/layout.tsx`에서 불러옴. 글꼴 목록(순서대로): Pretendard Variable · Pretendard · -apple-system · BlinkMacSystemFont · system-ui · Apple SD Gothic Neo · Noto Sans KR · sans-serif (현행 목록의 Pretendard GOV는 빼도 됨)
- 글자 스타일 이름은 디자인 시스템 그대로 (`tutie`도 원본 이름). 굵기는 디자인 시스템의 600·500·400 중에서 용도별로 정함. 자간 0.

| 이름 | 크기 | 굵기 | 줄간격 | 용도 |
|---|---|---|---|---|
| hero **(보충, 2026-12-20 사용자)** | 56 | 700 | 1.3 (자간 -0.02em) | 랜딩(`/intro`) 첫 화면 큰 제목, PC 폭(1024~)에서만 |
| heading-1 | 44 | 600 | 1.46 | 앱 화면에서는 쓰지 않음. 랜딩 칸 제목(PC) |
| heading-2 | 36 | 600 | 1.46 | 랜딩 첫 화면 큰 제목(휴대폰, 굵기 700) |
| heading-3 | 32 | 600 | 1.46 | 랜딩 큰 카드 제목(PC) |
| heading-4 | 28 | 600 | 1.46 | 빈 화면·완료 화면의 큰 숫자. 랜딩 칸 제목(휴대폰)·작은 카드 제목(PC) |
| tutie-1 | 24 | 600 | 1.46 | 탭 화면 큰 제목, "결정할 재료 N개" |
| tutie-2 | 20 | 600 | 1.46 | 바텀시트 재료 이름, 모달 제목 |
| tutie-3 | 18 | 600 | 1.46 | 구역 제목, 하위 화면 헤더 제목, 빈 화면 문구 |
| label-l | 16 | 600 | 1.46 | 버튼(md), 입력칸 이름, 결정 카드 재료 이름, 탭 전환 |
| label-m | 14 | 600 | 1.46 | 버튼(sm), 칩(굵기 500), 재료 타일 |
| label-s | 12 | 500 | 1.4 | 하단 탭 글자 |
| body-1 | 16 | 400 | 1.46 | 목록 재료 이름(500으로), 입력 글자, 본문 |
| body-2 | 14 | 400 | 1.46 | 보조 설명, 토스트, 남은 날, 담긴 이유 |
| caption-1 | 12 | 500 | 1.4 | 보관 구분 꼬리표, 개수 배지, 만료일 |
| caption-2 | 11 | 400 | 1.4 | 쓰지 않음 (11px은 읽기 어려움) |

## 4. 간격 · 라운드 · 그림자
- 간격 (4 배수, 디자인 시스템 그대로): space-1 4 · space-2 8 · space-3 12 · space-4 16 · space-5 20 · space-6 24 · space-8 32 · space-10 40 · space-12 48 · space-14 56 · space-16 64 · space-20 80
  - 화면 좌우 여백 16 · 구역 사이 24 · 카드 안 여백 16 · 목록 행 위아래 12 · 버튼 사이 8
  - 디자인 시스템의 2px 간격은 쓰지 않는다. **컴포넌트 내부 예외:** 꼬리표 안쪽 가로 6px·세로 2px은 현행 그대로 둔다
- 라운드 (4 배수): xs 4(꼬리표·체크박스) · sm 8(버튼·입력칸) · md 12(카드·검색칸·토스트·재료 타일) · lg 16(모달) · xl 20(바텀시트 위 모서리) · 2xl 24 · full 9999(가운데 남기기 버튼·개수 배지·스위치)
  - 코드 이름 대응: radius-4 → xs, radius-8 → sm, radius-12 → md, radius-16 → lg, radius-20 → xl, radius-24 → 2xl
- 투명도 **(보충)**: opacity.disabled 0.4 — 비활성 버튼·타일 (현행 ui.ts의 disabled:opacity-40과 같음)
- 움직임 **(보충)**: duration.fast 120ms(누름·칩 선택) · duration.base 200ms(행 사라짐·탭 전환) · duration.sheet 280ms(바텀시트·남기기 화면 올라옴) · toast 4000ms. 움직임 줄이기 설정이면 바로 바뀌게
- S5-1 메이 소개 움직임 (2026-12-22 사용자, 시간 값은 [가정]): 빛이 커지며 메이가 나타남 2000ms · 장면이 뜨면 카드 → 제목 → 설명이 아래에서 16px 떠오름 500ms, 150ms 간격으로 하나씩 · 표정 바뀜 300ms · 재료 카드 흐름 24초에 한 바퀴. 움직임 줄이기 설정이면 빛 효과·카드 흐름·떠오르기 없음
- S5-1 메이 소개 크기·여백 (2026-12-22 사용자: 메이 140, 여백 값은 [가정]): 메이 140 · 메이 위 80 · 메이와 카드 24 · 카드와 글 32 · 카드 사이 8. 높이 740 이하 화면은 여백을 줄이고, 600 이하는 메이도 100으로 줄인다
- 그림자 (디자인 시스템 shadow-level-1~4, 흐림 8 · 24 · 32 · 40)

| 단계 | 값 | 쓰는 곳 |
|---|---|---|
| elevation-1 | 0 2px 8px 0 rgba(23,23,26,0.08) | 하단 탭 막대 위쪽, 하단 고정 버튼 영역 |
| elevation-2 | 2px 4px 24px 0 rgba(23,23,26,0.08) | 768px 이상 가운데 화면, 가운데 남기기 버튼 |
| elevation-3 | 4px 4px 32px 0 rgba(23,23,26,0.08) | 토스트 |
| elevation-4 | 4px 6px 40px 0 rgba(23,23,26,0.08) | 바텀시트·모달 |

## 5. 그리드 · 브레이크포인트
PRD: 휴대폰 360~430px, iPhone Safari · Android Chrome. Figma 프레임 390px (3단계).

| 이름 | 범위 | 컬럼 | 거터 | 마진 |
|---|---|---|---|---|
| mobile | 0~767px | 4 | 8 | 16 |
| tablet | 768~1023px | 가운데 화면 1개(최대 448px) 안에서 mobile과 같음 | 8 | 16 (화면 안) |
| desktop | 1024px 이상 | tablet과 같음 | 8 | 16 (화면 안) |

- 768px 이상: 바깥은 background-wide, 가운데 448px 화면에 elevation-2 (현행 `layout.tsx`와 같음, 3단계 결정). PC 전용 배치 없음.
- 헤더 64 (2026-12-15 사용자, 56→64) · 하단 탭 72 + 기기 아래 안전 영역 (2026-12-15 사용자 예시 29:2671 참고, 56→72) · 누르는 곳 최소 44×44 (주요 버튼 48. 칩은 예외로 40, 2026-12-23 사용자).
- 하단 고정 버튼은 하단 탭이 없는 화면(S1-1·S1-2·시트)에서만, 탭이 있는 화면(S19)에서는 탭 바로 위.
- 안전 영역 (2026-12-23 사용자, 아이폰 홈 화면 앱에서 아래가 잘려 보임): `app/layout.tsx`의 `viewportFit: "cover"`가 있어야 기기 여백 값이 들어온다. 아래는 하단 탭·하단 고정 버튼·시트가, 위(시계 자리)는 전체 틀이 그만큼 띄운다. 화면 전체를 덮는 창을 새로 만들면 위 여백도 직접 넣는다.

## 6. 아이콘
- 세트: **Material Symbols Rounded** (Apache 2.0, 무료) (사용자: Material Symbols · Rounded)
- 크기: 20(목록 안·칩 안) · 24(헤더·탭·버튼) · 48(빈 화면)
- 굵기 400, 기본은 비움(fill 0), 선택된 탭은 채움(fill 1)
- 랜딩에만 쓰는 아이콘: delete · menu · expand_more · arrow_forward_ios · help · shopping_basket (2026-12-24)
- 쓰는 아이콘: 하단 탭(냉장고 kitchen · 요리 restaurant_menu · 살 것 shopping_cart · 우리 집 home), 남기기 add, 검색 search, 뒤로 arrow_back_ios_new, 닫기 close, 지우기 cancel(검색칸), 체크 check, 빼기 remove_circle_outline, 더보기 chevron_right, 복사 content_copy, 날짜 calendar_today, 알림 notifications · 영수증(S24): 영수증 receipt_long, 직접 입력 edit, 가리기 visibility_off, 펼치기 expand_more, 접기 expand_less, 빼 둔 것의 그림 cookie · ramen_dining · sports_bar · shopping_bag
- **버튼 두 개:** 큰 버튼이 두 개면 한 줄에 같은 폭으로 나란히 둔다(사이 8). 세 개면 앞의 둘을 나란히, 나머지 하나를 그 아래에 둔다. 그 하나가 [닫기]면 글자 버튼으로 두고 누르는 자리를 높이 44로 한다 (2026-12-23 사용자)
- 아이콘만 있는 버튼은 접근 이름(aria-label)을 단다. 뜻이 중요한 곳은 아이콘 옆에 글자를 함께 쓴다(하단 탭).

### 로고 Fridge Mate (2026-12-22 사용자 — 지금 쓰는 로고)
- 심볼: 냉장고 손잡이와 문틈이 한 줄로 이어져 F가 되고, 끝에 노란 불빛. 이어짐·공유의 뜻. 글자 "Fridge Mate"는 한글 로고와 같은 Dongle Bold를 도형으로 바꾼 것 (2026-12-23 사용자, 예전 Outfit SemiBold)
- Figma 04 Graphic: Logo/Fridge Mate 248:104 (가로·세로 × 기본·반전·검정·흰색) · 심볼 248:31 · 앱 아이콘 249:2831
- 한글 로고 "프리지메이트" (글꼴은 2026-12-22 시안 마, 이름은 2026-12-23 사용자: 1안 한 색): 심볼은 같고 글자는 Dongle Bold를 도형으로 바꾼 것. Figma Logo/프리지메이트 253:166 (가로·세로 × 기본·반전·검정·흰색). 획이 가늘어 가로형은 높이 28 이상 `[가정]`. 앱 화면에는 한글 로고를 쓴다(코드 `app/logo.tsx`), 영문 로고는 랜딩 스토리보드에 쓴다
- 색: primary-800 · system-yellow · font-gray-900. 반전은 흰 심볼 + 노란 불빛(파란 바탕), 한 색은 노란 불빛 자리를 뚫는다
- 쓰는 곳: S5-1 환영 = 한글 세로형 폭 125(글자 크기는 이전 로고와 같음), 아래 글과 간격 24 · S5-2 로그인 = 로고 없음, 제목과 설명만 (사용자) · S10 알림 미리보기 = 앱 아이콘 40 · 앱 아이콘·파비콘·알림 아이콘
- 여백은 심볼 폭의 절반 이상, 가장 작은 크기는 영문 가로형 높이 24 · 심볼 높이 16 `[가정]`
- 화면 읽기에는 "프리지메이트"로 읽힌다
- 아래 캐릭터 메이는 로고가 아니라 **안내 캐릭터**로 남는다(빈 화면 · 메이 소개 · 첫 설정 · 초대 받기). Logo/Vertical과 글꼴 Jua·Fredoka는 더 쓰지 않는다

### 캐릭터 메이 (예전 로고, 2026-12-15 추가, 사용자: 캐릭터형 시안)
- **캐릭터를 메이로 바꿈 (2026-12-22 사용자):** 냉장고 불빛 요정, 3D 그림(`public/may/`). 네 표정은 몸 모양이 같고 표정과 안은 재료만 다르다: 기본 = 당근 · 신선해요 = 청경채 · 추천해요 = 달걀 · 유통기한 임박 = 우유. 아래 쓰는 곳·크기·간격은 그대로이고, 예전 벡터 캐릭터의 안쪽 색 설명은 더 쓰지 않는다
- 출처: 사용자 로고 시안 캔버스 "냉장고 메이트 로고" › 캐릭터형 시안. Figma 04 Graphic의 컴포넌트 Logo/Mascot 57:4 (캐릭터 120×120 벡터) · Logo/Vertical 57:22 (캐릭터 136 + 글자 "냉장고 메이트" Jua 48 + "FRIDGE MATE" Fredoka SemiBold 12, 간격 space/1)
- 로고는 그림 자산이라 안쪽 색(primary-700 #2c72ff · gray-900 #17171a · 흰색 · 노랑 #ffc631, 옆 홈 마스크용 검정 #000000은 화면에 보이지 않음)과 글꼴(Jua·Fredoka)은 로고에서만 쓴다. 화면 글자·색은 계속 위 토큰만
- 글자색: 냉장고 메이트 color/text/primary · FRIDGE MATE color/text/secondary
- 캐릭터 표정 4종: Logo/Mascot 58:70 Expression = 기본 57:4 · 신선해요 58:19 · 추천해요 58:34 · 유통기한 임박 58:51 (시안 표정 그대로)
- 쓰는 곳 (2026-12-15 사용자):
  - S5-1 환영: Logo/Vertical (재료 그림 3개와 제목 글자를 대신함)
  - 빈 화면 96px: Empty state 변형 "그림"으로 넣는다 (2026-12-15 사용자: 아이콘 있음/없음 두 가지, 있음은 캐릭터 표정 변형). 위 여백 space/12 · 캐릭터와 제목 사이 space/3(12): S2 빈 · S19 빈 · S21-1 로그인 안 함 = 기본 / S3 다 정함 · S6 완료 = 신선해요 / S16 요리 없음 = 추천해요 / S18 결과 없음 · S9 만료 · S9 이미 다른 가구 · S6 실패 = 유통기한 임박 / S6 옮기는 중 = 기본
  - 입구 화면 64px, 소개 글 위(캐릭터와 제목 사이 space/3 = 12): S5-2 로그인(기본·보냄) · S5-3 첫 설정 = 기본
  - 회색 아이콘(Icon 48)은 Empty state에서 쓰지 않는다 (2026-12-15 사용자: 아이콘 버전 = 캐릭터)

## 7. 컴포넌트
3단계 공통 요소와 ★ 화면 구성 블록에 나오는 것 전부. 상태는 해당하는 것만. hover는 마우스가 있는 기기에서만.

| 컴포넌트 | 변형 · 크기 | 상태 | 쓰이는 화면 | 사용 규칙 |
|---|---|---|---|---|
| Button | primary · tonal · secondary · danger · danger-outline / md 48 · sm 36, 라운드 sm | 기본·hover·pressed(primary→primary-pressed, tonal→primary-tonal-pressed 바탕 + on-primary-tonal-pressed 글자)·disabled(opacity.disabled 0.4)·focus | 전체 | 화면에 primary는 하나. 위험한 일은 처음엔 danger-outline, 확인 모달에서 danger |
| Bottom CTA (하단 고정 버튼) | primary md 꽉 찬 너비, 위 여백 12·좌우 16 + 안전 영역, elevation-1 | 기본·pressed·disabled(0개)·로딩(저장 중) | S1-1, S1-2, S19 | 예외: S19의 0개는 흐리게 하지 않고 surface-muted 바탕 + text.secondary "산 재료 남기기" (2026-12-23). 개수를 문구에 넣는다 ("3개 남기기") |
| Text link | primary 밑줄 | 기본·hover·pressed·focus | S5-1, S5-2, S5-3, S14, S21-1 | 문장 안이나 짧은 물음 바로 뒤에서만 (예: "초대 링크가 있나요? 링크로 들어가기", 2026-12-15) |
| Bottom tab bar | 72 + 안전 영역, 탭 4개 + 가운데 남기기. 탭 항목 72: 위아래 12(space/3) · 아이콘 24 ↔ 글 4(space/1), 위 정렬 | 탭: 기본·선택·pressed·focus | S2, S16, S19, S21-1 | 선택된 탭은 icon.active + 채운 아이콘 + 글자 굵게. 글자는 label-s, 항상 보임 |
| Add button (가운데 남기기) | 48 원형, primary 바탕, add 아이콘 24, elevation-2 | 기본·pressed·focus | 하단 탭 | 누르면 S1-1가 아래에서 올라옴. 접근 이름 "재료 남기기" |
| Count badge | 높이 20, 라운드 full, primary 바탕 + on-primary caption-1 | 기본 · 99+ | 하단 탭(살 것) | 0이면 숨김 |
| Header | 64 · 큰 제목형(tutie-1, 왼쪽) · 뒤로형(tutie-3) · 닫기형 | 기본 · 스크롤됨(아래 border) | 전체 | 오른쪽 아이콘 버튼 최대 2개 |
| Icon button | 44×44 누르는 곳, 아이콘 24 | 기본·pressed·disabled·focus | 헤더, 행 | 접근 이름 필수 |
| Chip single (칩) | 높이 40, 알약 모양(라운드 full), 1px border-strong 테두리, 안쪽 좌우 16, 사이 4, label-m 500, text.primary | 기본(surface)·선택(surface-subtle 바탕·border-selected 테두리·앞에 체크 20)·pressed(surface-muted)·disabled·focus | S2·S1-1·S23(구분 거르기), S16(분류), S1-2·S12(구분·유통기한), S18(최근 검색: 고르지 않는 칩) | 서비스의 칩은 이것 하나다 (2026-12-23 사용자. 예전 둥근 칩 Chip은 지움). 거르기 줄은 한 줄에 다 안 들어가면 가로 스크롤, S1-2·S12는 여러 줄로 접힌다. 랜딩(/intro) 휴대폰 그림도 새 칩이다(2026-12-24) |
| Chip multi (여러 개 고르는 칩) | Chip single과 같음 | 고르기 전에도 체크(icon.default)가 보인다 | 아직 없음 | Figma에만 있다. 쓰는 화면이 생기면 앱에 만든다 |
| Segmented tabs | 높이 40, label-l, 선택 아래 2px primary 막대 | 기본·선택·pressed·focus | S16 | 탭 2개 |
| Storage badge (구분 꼬리표) | 라운드 xs, surface-muted 바탕, caption-1, 안쪽 6×2 | 기본 | S2, S13, S18 | 냉장·냉동·신선·소스·기타 |
| D-day label (남은 날) | body-2 | 여유(text.secondary "D-12") · 7일 안(text.primary 굵게 "D-3", "오늘까지") · 기한 지남(state.error "기한 지남") · 기한 없음(text.secondary) | S2, S13, S18 | 색만으로 전하지 않고 글자로 |
| Decision card (결정 카드) | surface, border, 라운드 md, 안쪽 16 · 재료 이름 label-l + 꼬리표 + 남은 날 | 기본·pressed·focus·기한 지남 | S2 | "결정할 재료 N개" 제목(tutie-1) 아래 세로로. 누르면 S13 |
| Section header | tutie-3 + 개수(label-m text.secondary) | 기본 | S2, S16, S21-1 | 구역 사이 24 |
| Item row (재료 행) | 최소 56, 재료 이름 body-1 500 · 꼬리표 · 남은 날 | 기본·pressed·focus·처리됨(duration.base 200ms 뒤 사라짐) | S2, S18 | 행 전체가 누르는 곳 |
| Bottom sheet | 위 라운드 xl, 손잡이 40×4(gray-300), 안쪽 24·16, elevation-4, 뒤 overlay | 열림·닫힘·끌기 (duration.sheet 280ms) | S13, S24-0, S24-1 | 큰 버튼 두 개 이하 + 보조 동작. 아래로 끌거나 바깥을 누르면 닫힘 |
| Method option (방법 고르기) — 2026-12-23 추가 | 높이 76, 왼쪽 아이콘 상자 · 제목 label-l + 설명 body-2 · 오른쪽 chevron_right. Primary(primary-tonal 바탕) · Default(흰 바탕 + 테두리) | 기본·pressed·focus | S24-0 | 카드 전체가 누르는 곳. 권하는 방법 하나만 Primary. 설명이 있어 나란히 두지 않고 위아래로 쌓는다 |
| Toast | surface-inverse, text.on-inverse body-2, 라운드 md, elevation-3, 하단 탭 위 16 | 기본 · 되돌리기 있음 · 오류(다시 시도) | S13, S1-2, S19, S21-1 | toast 4000ms 뒤 사라짐. 동작 글자는 on-inverse label-m 밑줄 |
| Confirm modal | surface, 라운드 lg, 안쪽 24, 제목 tutie-2 + 설명 body-2 secondary, 버튼 secondary + danger | 기본·처리 중 | S12, S21-1, S21-2 | 되돌릴 수 없는 일만. 실행 버튼에 동사("내보내기") |
| Input | 높이 48, 라운드 sm, border-strong, 이름은 위에 label-l | 기본·focus(focus 테두리 + primary-100 링 2px)·error(state.error 테두리 + 아래 오류 문구)·disabled | S5-2, S5-3, S12, S21-1 | 이름을 항상 보이게 (AA 예외 보완) |
| Search field | 높이 48, 라운드 md, surface-muted 바탕, search 아이콘 + 지우기 버튼 | 기본·focus·입력됨·disabled | S18, S1-1 | 초성으로도 찾음. 열리면 바로 입력 |
| Date field | Input과 같은 모양, 기기 기본 날짜 고르기 | 기본·focus·error | S12, S1-2 | 칩 "날짜"를 누르면 열림 |
| Ingredient tile (재료 타일) | 4열, 높이 72, 라운드 md, border · 이름 label-m 가운데 | 기본·선택(primary-tonal 바탕 + primary 2px 테두리 + 왼쪽 위 check 20)·pressed·focus | S1-1 | 그림·사진 없이 이름만 (레퍼런스 일러스트 쓰지 않음) |
| Ingredient card (재료 카드) — 2026-12-15 추가 | 2열(가로 (358-8)/2=175), surface, border-subtle 1px, 라운드 lg, 안쪽 16, 세로 간격 8 · 재료 그림 48×48(Figma 04 Graphic "Set — 재료 60종" 20:2, 2026-12-23. 이름에 맞는 그림이 없으면 구분 그림: 냉장 반찬통 · 냉동 얼음 · 신선 바구니 · 소스병 · 기타 종이봉투) · 이름 label-l · 꼬리표 + 남은 날 | 기본·pressed(surface-muted)·focus·기한 지남(남은 날 error) | S2 | 카드 전체가 누르는 곳(→ S13). 그림은 재료별 일러스트 — 디자인 하네스 `work/fridge-mate/visual-assets/ingredients/STYLE.md`의 재료 일러스트 20종(Figma 04 Graphic). 세트에 없는 재료는 보관 구분 아이콘 `[가정]`
| Review banner (곧 기한이 끝나요 띠) — 2026-12-22 수정 | 최소 56(두 줄이면 67), surface-subtle 바탕, 라운드 md, 안쪽 16×12 · 왼쪽 아이콘(icon/default) · "곧 기한이 끝나요 N개" label-l text/primary, 그 아래 "유통기한 7일 안 남았어요" body-2 text/secondary · 오른쪽 chevron | 기본·pressed(surface-muted)·focus | S2 | 그런 재료가 없으면 숨김. 누르면 S3 |
| Action row (치우기 행) — 2026-12-15 추가·수정 | 최소 56 · 첫 줄 이름 body-1 500 + 꼬리표 + 남은 날 · 둘째 줄 body-2 text/secondary(남긴 사람·날짜 / 치운 사람) · 오른쪽 sm 버튼 2개(간격 8) 또는 결과 꼬리표 | 치우기 전([버렸어요 secondary][다 썼어요 tonal]) · 다 썼어요(primary-tonal) · 버렸어요(surface-muted) · 처리 중 | S3 | 모든 행의 버튼 자리 같음. 치우면 버튼 없음 |
| Edit row (고른 재료 행) | 최소 64, 그림 44 · 이름 · "구분 · 기한" · 바꾸기 · 빼기 아이콘 버튼. 테두리 상자(라운드 md) 안에 쌓음 | 기본·focus·고치는 중 · "따로 정함" 표시 | S1-2 | 행을 누르면 바로 아래에 그 재료만 고치는 선택지가 펼쳐진다. 바탕은 흰색 그대로(고른 칩의 연회색과 구별, 2026-12-23). 그림이 없는 재료는 구분 아이콘 (2026-12-23) |
| Sentence button (문장 속 드롭다운) | 높이 44, 알약 모양(라운드 full), 1px icon.default 테두리, 안쪽 왼쪽 16·오른쪽 12, tutie-2(폭 360 미만은 tutie-3), 화살표 24 | 기본(surface)·펼침(surface-muted, 화살표 위로)·focus | S1-2 | 문장 속에서 누를 수 있는 말에만 쓴다. 누르지 못하는 문장(S19 상태 문장)에는 쓰지 않는다 (2026-12-23 사용자: 파란 밑줄에서 알약 모양으로) |
| Dropdown list (드롭다운 목록) | 버튼 아래 4, 라운드 md, 1px border, 안쪽 4, elevation-2. 한 줄(Dropdown option)은 높이 44, 라운드 sm, body-1, 오른쪽에 체크 20 | 기본·선택(primary-800 글자 + 체크)·pressed·focus | S1-2 | Sentence button을 누르면 뜬다. 고르기·바깥 누르기·Esc로 닫힌다. 화살표 키로 옮긴다 (2026-12-23 사용자: 칩 대신 목록) |
| Checkbox | 24, 라운드 xs, border-strong · 체크되면 primary 바탕 + 흰 check | 기본·체크·pressed·disabled·focus | S19 | 행 전체가 누르는 곳 |
| Shopping row (살 것 행) | 최소 64, 체크박스 · 그림 44 · 이름 label-l(두 줄까지) · 구분·담긴 이유·담은 사람 body-2 secondary · "빼기" 버튼(secondary sm, 누르는 곳 44). 테두리 상자 안에 쌓음 | 기본·체크·pressed·focus | S19 | 빼기를 뺀 행 전체가 체크하는 곳. 밀어서 빼기는 없다. 빼기는 이 버튼 하나 (2026-12-16 사용자, 2026-12-23 글자만 있으니 버튼으로 안 보여 다시 테두리 버튼으로) |
| Recipe row (레시피 행) | 요리 이름 label-l · "재료 3/4" body-2 · "곧 기한 재료" 꼬리표(primary-tonal) | 기본·pressed·focus | S16 | 많이 갖춘 순 |
| Member row (구성원 행) | 높이 50(위아래 4), 이름 body-1 · "나" 꼬리표 · 내보내기 sm danger-outline | 기본·pressed·focus | S21-1 | 나에게는 내보내기 없음. 내보내기는 "관리"를 눌렀을 때만 보이고, 평소에는 버튼 없는 변형(Button=No). 행 사이 선 없음 (2026-12-23 사용자) |
| Invite link box | surface-subtle, 라운드 md, 안쪽 16 · 링크 body-2 secondary(한 줄 줄임) · 만료일 caption-1 · 버튼 tonal "링크 복사", 만료되면 "다시 만들기" | 기본·복사됨(토스트)·만료 | S21-1 초대 창 | 화면에 바로 두지 않고 "가족 초대하기"를 누르면 여는 창 안에 (2026-12-23 사용자) |
| Switch | 48×28, 켜짐 primary · 꺼짐 border-strong 트랙, 손잡이 흰색 | 켜짐·꺼짐·disabled·focus | S21-1 | 옆에 "켜짐/꺼짐" 글자 (AA 예외 보완) |
| Settings row | 최소 50 (2026-12-23 사용자, 전에는 56), body-1 + chevron_right 또는 스위치 | 기본·pressed·focus | S21-1, S21-2, S10 | |
| Notice (안내 띠) | 현행 notice: info·success·warning·error, 라운드 sm, 앞에 표시 글자(i ✓ !) | 기본 · 닫기 있음 | S2(로그인 안 함, 홈 화면 추가 안내) | 색만으로 전하지 않는다 |
| Empty state | 변형 그림 = 없음 · 기본 · 신선해요 · 추천해요 · 유통기한 임박 (있음은 Logo/Mascot 96, 제목과 사이 space/3) · 문구 tutie-3 · 설명 body-2 secondary · 버튼 tonal md 1개 | 그림 5종 | S6, S2, S18, S16, S19, S21-1, S9, S3 | 다음 행동 하나만. 그림 없음은 캐릭터가 어울리지 않는 곳에 (2026-12-15 세트 72:442) |
| Skeleton (로딩 자리) | surface-muted, 라운드 sm, 목록 모양 | 로딩(깜빡임, 움직임 줄이기 설정이면 멈춤) | S2, S16, S19 | 현행 "불러오는 중…" 문구를 대신 |

컴포넌트 수: 33

## 8. 문구 톤
- 존댓말 수준: 해요체 ("남겼어요", "곧 기한이 끝나는 재료가 3개 있어요"). 현행 저장소 문구와 같은 톤. 명령보다 제안 ("~해 주세요"는 오류 해결 때만).
- 제목: 지금 할 일을 한 문장으로 ("무엇을 남길까요?", "3개를 남겨요").
- 버튼 문구: 동사 또는 "~하기"로 끝내고, 개수가 있으면 넣는다 ("3개 남기기", "다 썼어요", "버렸어요"처럼 완료를 알리는 버튼은 현행 그대로 과거형). "확인"·"예" 같은 뜻 없는 문구는 쓰지 않는다.
- 결과 문구(토스트): 과거형 + 되돌리기 ("두부를 버렸어요 · 되돌리기").
- 오류 문구: 무엇이 안 됐는지 + 어떻게 하면 되는지, 탓하지 않는다 ("저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.").
- 숫자는 아라비아 숫자, 날짜는 "12월 20일(토)", 남은 날은 "D-3"·"오늘까지"·"기한 지남".
- 레퍼런스 앱의 문장은 그대로 쓰지 않는다.

## 확정된 가정 (사용자, 2026-12-15)
- (확정) 아이콘은 Material Symbols의 둥근 형태(Rounded)로 한다 — 사용자는 세트만 골랐다
- (확정) color.overlay(gray-900 40%)·on-primary-tonal-pressed, 투명도(opacity)·크기(size)·레이아웃(layout)·움직임(motion) 값은 디자인 시스템에 없어 이번에 보충했다
- (확정) 글자 스타일별 굵기는 디자인 시스템의 600·500·400 안에서 이번에 정했다 (원본에는 크기·줄간격만 있음)


## 화면 크기 (2026-12-15 추가, 사용자)
- 화면 기본 크기 390×844. 내용이 짧아도 최소 높이 844, 남는 높이는 내용 영역이 채우고 하단 탭·하단 고정 버튼은 맨 아래에 붙는다. 내용이 길면 세로로 늘어난다(스크롤).
- 여백 리듬 (2026-12-15 사용자 예시 29:2492 참고): 화면 좌우 16 · 묶음 사이 32(space/8) · 제목↔그림 12(space/3) · 글↔버튼 32 · 빈 화면 위아래 48(space/12) · 하단 탭이 없는 하단 고정 버튼 아래 40(space/10)

## 카카오·구글 로그인 버튼 (2026-12-22, 이 문서 색 규칙의 예외)

- S5-2 로그인에만 쓴다. 각 회사의 버튼 규칙 때문에 우리 색 대신 정해진 색을 쓴다.
- 카카오: 바탕 #FEE500 · 말풍선 심볼 #000000 · 글자 #000000 85% · 라운드 12 · 글자 "카카오 로그인"
- 구글: 바탕 #FFFFFF · 테두리 #747775 · 글자 #1F1F1F · 여러 색 G 심볼 · 글자 "Google로 로그인"
- 둘 다 높이 48, 글자 label-l(600), 화면 폭에 맞춤
