// 레시피 재료 맞추기 (decisions.md D13·D17, docs/recipes.md "맞추는 규칙")
// 1. 재료 사전의 비슷한 이름 중 하나라도 재고 이름에 들어 있으면 "있음"
// 2. 기본 재료(소금·간장 …)는 레시피에 넣지 않았으므로 따로 빼지 않는다
// 3. 없는 재료는 대체 재료 중 재고에 있는 것을 보여 준다
import { addDays } from "./dates";
import type { Storage } from "./local-items";

export type RecipeCategory = "찌개" | "볶음" | "덮밥" | "찜";
export const RECIPE_CATEGORIES: RecipeCategory[] = ["찌개", "볶음", "덮밥", "찜"];

export type Ingredient = { key: string; aliases: string[]; substitutes: string[] };
export type Recipe = { code: string; name: string; category: RecipeCategory; ingredients: string[] };
export type StockItem = { name: string; storage: Storage; expires_on: string | null };

export type RecipeMatch = {
  have: { key: string; item: StockItem }[];
  missing: { key: string; substitutes: string[] }[];
};

function aliasesOf(key: string, dictionary: Map<string, Ingredient>) {
  return dictionary.get(key)?.aliases ?? [key];
}

/** 이 재료를 가진 재고 (여러 개면 유통기한이 빠른 것, 기한 없음은 뒤) */
function findStock(key: string, dictionary: Map<string, Ingredient>, stock: StockItem[]) {
  const aliases = aliasesOf(key, dictionary);
  const found = stock.filter((item) => aliases.some((alias) => item.name.includes(alias)));
  found.sort((a, b) => (a.expires_on ?? "9999").localeCompare(b.expires_on ?? "9999"));
  return found[0] ?? null;
}

export function matchRecipe(recipe: Recipe, dictionary: Map<string, Ingredient>, stock: StockItem[]): RecipeMatch {
  const have: RecipeMatch["have"] = [];
  const missing: RecipeMatch["missing"] = [];
  for (const key of recipe.ingredients) {
    const item = findStock(key, dictionary, stock);
    if (item) {
      have.push({ key, item });
      continue;
    }
    const substitutes = (dictionary.get(key)?.substitutes ?? []).filter((sub) => findStock(sub, dictionary, stock));
    missing.push({ key, substitutes });
  }
  return { have, missing };
}

/** 곧 기한이 끝나는 재고인지 (D9: 유통기한 7일 전부터, 기한이 지난 것도 포함) */
export function isSoon(item: StockItem, today: string): boolean {
  return item.expires_on !== null && today >= addDays(item.expires_on, -7);
}

/** 이 요리에 쓰는 재고 중 곧 기한인 것의 이름 (S16 "곧 기한 재료") */
export function soonNames(match: RecipeMatch, today: string): string[] {
  return match.have.filter(({ item }) => isSoon(item, today)).map(({ item }) => item.name);
}
