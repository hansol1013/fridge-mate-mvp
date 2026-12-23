// 재료 카드 아이콘: 재료 이름으로 그림을 고른다.
// - 위에서부터 차례로 보고, 이름에 단어가 들어 있으면 그 줄을 쓴다. (먼저 맞은 것이 이긴다)
//   예) "굴소스"는 "소스"가 먼저 맞아 소스병, "닭갈비"는 "닭"이 먼저 맞아 닭고기, "고추장"은 "고추"보다 "고추장"이 먼저 맞아 장류 통,
//       "국간장"은 장류 줄에 없고 "간장"이 병 소스 줄에 맞아 소스병
// - 그림(image)은 Figma "Set — 재료 60종"(노드 20:2)을 배경을 투명하게 바꿔 public/ingredients/에 넣은 것이다.
//   그림이 없는 재료는 이모지를 쓴다.
// - 단어 목록은 docs/recipes.md 재료 사전의 "비슷한 이름"을 바탕으로 자주 넣는 재료를 더했다. (가정)
// - "무"는 한 글자라 "단무지"·"무침"에도 들어 있다. 그래서 이름 전체를 보고 맞춘다. (무 · 세척무 · 무 1개)
// - 어느 것에도 맞지 않으면 보관 구분 그림을 쓴다. (냉장 반찬통 · 냉동 얼음 · 신선 바구니 · 소스병 · 기타 종이봉투)
// 아이콘은 꾸밈이라 화면 읽기 프로그램에는 읽히지 않게 한다(aria-hidden, alt="").

export type IngredientImage =
  | "egg" | "milk" | "tofu" | "green-onion" | "onion" | "garlic" | "potato" | "carrot" | "zucchini" | "napa-cabbage"
  | "chili" | "mushroom" | "pork" | "beef" | "chicken" | "fish" | "sausage" | "cheese" | "dumpling" | "paste-jar" | "sauce-bottle"
  // 2026-12-23 사용자: 39종 더함
  | "lettuce" | "perilla-leaf" | "spinach" | "broccoli" | "cucumber" | "sweet-potato" | "bean-sprouts" | "corn" | "tomato" | "radish"
  | "cabbage" | "bell-pepper" | "eggplant" | "kabocha" | "chives" | "seaweed" | "kimchi" | "avocado" | "apple" | "banana" | "tangerine"
  | "strawberry" | "grape" | "lemon" | "shrimp" | "squid" | "salmon" | "fish-cake" | "duck" | "butter" | "yogurt" | "rice-cake"
  | "noodles" | "bread" | "curry-powder" | "storage-fridge" | "storage-freezer" | "storage-fresh" | "storage-etc";

type Row = [words: (string | RegExp)[], emoji: string, image?: IngredientImage];

const BY_NAME: Row[] = [
  // 장류·잼처럼 통에 담긴 것 → 장류 통. 병 소스 줄보다 먼저 본다.
  [["된장", "고추장", "쌈장", "춘장", "짜장", "청국장", "막장", "초장", "잼", "땅콩버터"], "🫙", "paste-jar"],
  // 긴 병에 담긴 소스·기름 → 소스병
  [["소스", "케첩", "케찹", "마요네즈", "드레싱", "간장", "액젓", "식초", "올리고당", "물엿", "참기름", "들기름", "식용유", "올리브유", "포도씨유", "오일", "맛술", "미림"], "🍶", "sauce-bottle"],
  [["닭", "치킨"], "🍗", "chicken"],
  [["오리"], "🍖", "duck"],
  [["돼지", "삼겹", "목살", "앞다리", "뒷다리", "대패", "항정", "베이컨"], "🥓", "pork"],
  [["소고기", "쇠고기", "차돌", "우삼겹", "양지", "사태", "등심", "불고기", "갈비", "스테이크", "다짐육"], "🥩", "beef"],
  [["소시지", "햄", "스팸"], "🌭", "sausage"],
  [["어묵", "오뎅"], "🍢", "fish-cake"],
  [["만두"], "🥟", "dumpling"],
  [["새우"], "🦐", "shrimp"],
  [["오징어", "문어", "낙지", "쭈꾸미", "주꾸미"], "🦑", "squid"],
  [["연어"], "🐟", "salmon"],
  [["생선", "고등어", "갈치", "삼치", "조기", "참치", "명태", "동태"], "🐟", "fish"],
  [["두부"], "🧈", "tofu"],
  [["계란", "달걀"], "🥚", "egg"],
  [["우유"], "🥛", "milk"],
  [["치즈"], "🧀", "cheese"],
  [["버터"], "🧈", "butter"],
  [["요거트", "요구르트"], "🥣", "yogurt"],
  [["김치", "묵은지", "깍두기"], "🥬", "kimchi"],
  // "양배추"에 "배추"가 들어 있어 먼저 본다
  [["양배추"], "🥬", "cabbage"],
  [["배추"], "🥬", "napa-cabbage"],
  [["상추"], "🥬", "lettuce"],
  [["깻잎"], "🥬", "perilla-leaf"],
  [["시금치"], "🥬", "spinach"],
  [["부추"], "🌿", "chives"],
  [["대파", "쪽파", "실파", "미나리"], "🌿", "green-onion"],
  [["양파"], "🧅", "onion"],
  [["마늘"], "🧄", "garlic"],
  [["고추"], "🌶️", "chili"],
  [["고구마"], "🍠", "sweet-potato"],
  [["감자"], "🥔", "potato"],
  [["당근"], "🥕", "carrot"],
  // "단호박"에 "호박"이 들어 있어 먼저 본다
  [["단호박"], "🎃", "kabocha"],
  [["애호박", "호박", "주키니"], "🥒", "zucchini"],
  [["오이"], "🥒", "cucumber"],
  [["파프리카", "피망"], "🫑", "bell-pepper"],
  [["가지"], "🍆", "eggplant"],
  [[/^(조선|세척|햇|가을|겨울|월동)?무(\d.*|반.*|한.*|\(.*)?$/], "🥬", "radish"],
  [["브로콜리"], "🥦", "broccoli"],
  [["버섯", "표고", "느타리", "새송이", "팽이", "양송이"], "🍄", "mushroom"],
  [["숙주", "콩나물"], "🌱", "bean-sprouts"],
  [["미역"], "🌿", "seaweed"],
  [["옥수수"], "🌽", "corn"],
  [["토마토"], "🍅", "tomato"],
  [["아보카도"], "🥑", "avocado"],
  [["사과"], "🍎", "apple"],
  [["바나나"], "🍌", "banana"],
  [["귤", "오렌지", "한라봉"], "🍊", "tangerine"],
  [["딸기"], "🍓", "strawberry"],
  [["포도"], "🍇", "grape"],
  [["레몬"], "🍋", "lemon"],
  [["떡"], "🍡", "rice-cake"],
  [["당면", "라면", "국수", "우동", "파스타", "스파게티", "면"], "🍜", "noodles"],
  [["카레"], "🍛", "curry-powder"],
  [["밥", "햇반"], "🍚"],
  [["빵", "식빵"], "🍞", "bread"],
  [["피자"], "🍕"],
  [["아이스크림"], "🍨"],
  [["맥주"], "🍺"],
  [["주스", "음료"], "🧃"],
];

const BY_STORAGE: Record<string, { emoji: string; image?: IngredientImage }> = {
  냉장: { emoji: "🥡", image: "storage-fridge" },
  냉동: { emoji: "🧊", image: "storage-freezer" },
  신선: { emoji: "🥬", image: "storage-fresh" },
  소스: { emoji: "🍶", image: "sauce-bottle" },
  기타: { emoji: "📦", image: "storage-etc" },
};

export type ItemIcon = { emoji: string; src?: string };

export function itemIcon(name: string, storage: string): ItemIcon {
  // "오리지널 요거트" · "오리엔탈"은 오리고기가 아니다
  const n = name.replace(/\s/g, "").replace(/오리지[널날]|오리엔탈/g, "");
  for (const [words, emoji, image] of BY_NAME) {
    if (words.some((w) => (typeof w === "string" ? n.includes(w) : w.test(n)))) return { emoji, src: image && `/ingredients/${image}.png` };
  }
  const s = BY_STORAGE[storage] ?? BY_STORAGE.기타;
  return { emoji: s.emoji, src: s.image && `/ingredients/${s.image}.png` };
}
