# docs

서비스 문서와 디자인 문서를 모아 두는 곳이에요. 05~10은 디자인 문서이고, 01~04·decisions·slices와 다르면 그쪽을 따라요.
Claude는 기능을 만들기 전에 이 폴더의 문서를 먼저 읽어요.

| 파일 | 내용 |
| --- | --- |
| `01_market.md` | 시장조사 |
| `02_interview.md` | 인터뷰 |
| `03_domain-story.md` | 도메인 스토리 |
| `04_prd.md` | PRD (만들 기능 정리) |
| `05_design-prd.md` | 디자인용 PRD (기능 번호 F-01~와 슬라이스 대응) |
| `06_screen-structure.md` | 화면 구조 (하단 탭, 화면 목록, 사용자 흐름. 영수증 S24 포함) |
| `07_design-rules.md` | 디자인 규칙 (색·글자·간격·컴포넌트·접근성) |
| `08_design-tokens.json` | 디자인 값 (`app/globals.css`와 같은 값) |
| `09_figma-log.md` | Figma 작업 기록 (파일: https://www.figma.com/design/2crjtmloqLspyMof1nmhdf) |
| `10_references.md` | 레퍼런스 조사 (디자인 방향을 고른 근거, 캡처는 디자인 하네스에 보관) |
| `11_default-expiry.md` | 재료별 보통 기한 표 (S22, 사용자 확인 2026-12-23) |
| `12_landing-storyboard.md` | 랜딩페이지(`/intro`) 스토리보드 — 칸별 배치·문구·움직임 (초안, 확인 기다리는 중) |
| `13_barcode-research.md` | 바코드로 재료 남기기 조사 (1단계 초안, 정한 것 없음) |
| `14_barcode-direction.md` | 바코드로 재료 남기기 방향 비교 (2단계, 3안 영수증으로 정함) |
| `15_receipt-prd.md` | 영수증으로 재료 남기기 기획서 (시안까지 승인, 개발 전) |
| `decisions.md` | 구현 전 결정사항 (화면·DB·권한 설계 기준) |
| `recipes.md` | 추천 요리용 레시피 30개와 재료 사전 |
| `slices.md` | 버티컬 슬라이스 목록 (만들 순서와 완료 조건) |

문서를 하나 완성할 때마다 위 이름 그대로 이 폴더에 저장해 주세요.
