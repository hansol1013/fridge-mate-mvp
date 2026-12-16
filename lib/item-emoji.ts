// 재료 카드 아이콘: 재료 이름으로 그림을 고른다.
// - 위에서부터 차례로 보고, 이름에 단어가 들어 있으면 그 줄을 쓴다. (먼저 맞은 것이 이긴다)
//   예) "굴소스"는 "소스"가 먼저 맞아 소스병, "닭갈비"는 "닭"이 먼저 맞아 닭고기, "고추장"은 "고추"보다 "고추장"이 먼저 맞아 장류 통,
//       "국간장"은 장류 줄에 없고 "간장"이 병 소스 줄에 맞아 소스병
// - 그림(image)은 Figma "Set — 재료 21종"(노드 20:2)을 배경을 투명하게 바꿔 public/ingredients/에 넣은 것이다.
//   그림이 없는 재료는 이모지를 쓴다.
// - 단어 목록은 docs/recipes.md 재료 사전의 "비슷한 이름"을 바탕으로 자주 넣는 재료를 더했다. (가정)
// - 어느 것에도 맞지 않으면 보관 구분 그림을 쓴다.
// 아이콘은 꾸밈이라 화면 읽기 프로그램에는 읽히지 않게 한다(aria-hidden, alt="").

export type IngredientImage =
  | "egg" | "milk" | "tofu" | "green-onion" | "onion" | "garlic" | "potato" | "carrot" | "zucchini" | "napa-cabbage"
  | "chili" | "mushroom" | "pork" | "beef" | "chicken" | "fish" | "sausage" | "cheese" | "dumpling" | "paste-jar" | "sauce-bottle";

type Row = [words: string[], emoji: string, image?: IngredientImage];

const BY_NAME: Row[] = [
  // 장류·잼처럼 통에 담긴 것 → 장류 통. 병 소스 줄보다 먼저 본다.
  [["된장", "고추장", "쌈장", "춘장", "짜장", "청국장", "막장", "초장", "잼"], "🫙", "paste-jar"],
  // 긴 병에 담긴 소스·기름 → 소스병
  [["소스", "케첩", "케찹", "마요네즈", "드레싱", "간장", "액젓", "식초", "올리고당", "물엿", "참기름", "들기름", "식용유", "올리브유", "맛술", "미림"], "🍶", "sauce-bottle"],
  [["닭", "치킨"], "🍗", "chicken"],
  [["오리"], "🍖"],
  [["돼지", "삼겹", "목살", "앞다리", "뒷다리", "대패", "항정", "베이컨"], "🥓", "pork"],
  [["소고기", "쇠고기", "차돌", "우삼겹", "양지", "사태", "등심", "불고기", "갈비", "스테이크", "다짐육"], "🥩", "beef"],
  [["소시지", "햄", "스팸"], "🌭", "sausage"],
  [["어묵", "오뎅"], "🍢"],
  [["만두"], "🥟", "dumpling"],
  [["새우"], "🦐"],
  [["오징어", "문어", "낙지", "쭈꾸미", "주꾸미"], "🦑"],
  [["생선", "고등어", "연어", "갈치", "삼치", "조기", "참치", "명태", "동태"], "🐟", "fish"],
  [["두부"], "🧈", "tofu"],
  [["계란", "달걀"], "🥚", "egg"],
  [["우유"], "🥛", "milk"],
  [["치즈"], "🧀", "cheese"],
  [["버터"], "🧈"],
  [["요거트", "요구르트"], "🥣"],
  [["김치", "묵은지", "배추"], "🥬", "napa-cabbage"],
  [["상추", "깻잎", "시금치"], "🥬"],
  [["대파", "쪽파", "실파", "부추", "미나리"], "🌿", "green-onion"],
  [["양파"], "🧅", "onion"],
  [["마늘"], "🧄", "garlic"],
  [["고추"], "🌶️", "chili"],
  [["고구마"], "🍠"],
  [["감자"], "🥔", "potato"],
  [["당근"], "🥕", "carrot"],
  [["애호박", "호박", "주키니", "오이"], "🥒", "zucchini"],
  [["브로콜리"], "🥦"],
  [["버섯", "표고", "느타리", "새송이", "팽이", "양송이"], "🍄", "mushroom"],
  [["숙주", "콩나물"], "🌱"],
  [["옥수수"], "🌽"],
  [["토마토"], "🍅"],
  [["아보카도"], "🥑"],
  [["사과"], "🍎"],
  [["바나나"], "🍌"],
  [["귤", "오렌지", "한라봉"], "🍊"],
  [["딸기"], "🍓"],
  [["포도"], "🍇"],
  [["레몬"], "🍋"],
  [["떡"], "🍡"],
  [["당면", "라면", "국수", "우동", "파스타", "스파게티", "면"], "🍜"],
  [["카레"], "🍛"],
  [["밥", "햇반"], "🍚"],
  [["빵", "식빵"], "🍞"],
  [["피자"], "🍕"],
  [["아이스크림"], "🍨"],
  [["맥주"], "🍺"],
  [["주스", "음료"], "🧃"],
];

const BY_STORAGE: Record<string, { emoji: string; image?: IngredientImage }> = {
  냉장: { emoji: "🥡" },
  냉동: { emoji: "🧊" },
  신선: { emoji: "🥬" },
  소스: { emoji: "🍶", image: "sauce-bottle" },
  기타: { emoji: "📦" },
};

export type ItemIcon = { emoji: string; src?: string };

export function itemIcon(name: string, storage: string): ItemIcon {
  const n = name.replace(/\s/g, "");
  for (const [words, emoji, image] of BY_NAME) {
    if (words.some((w) => n.includes(w))) return { emoji, src: image && `/ingredients/${image}.png` };
  }
  const s = BY_STORAGE[storage] ?? { emoji: "📦" };
  return { emoji: s.emoji, src: s.image && `/ingredients/${s.image}.png` };
}
