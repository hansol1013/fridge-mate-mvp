import "server-only";
import { todayKst } from "./dates";
import { type Ingredient, type Recipe, type RecipeMatch, type StockItem, matchRecipe, soonNames } from "./recipe-match";
import { getHouseholdItems } from "./server-items";
import { createClient } from "./supabase/server";

// 레시피 불러오기 (slices.md S14·S16). 레시피는 모든 가구가 같은 목록을 읽기만 한다 (RLS: 로그인한 사람 읽기).
// 맞추기는 내 가구의 냉장고 재료(다 쓰거나 버리거나 지운 재료 빼고)로 한다 (RLS: 같은 가구만).

type RecipeRow = {
  code: string;
  name: string;
  category: Recipe["category"];
  sort: number;
  recipe_ingredients: { ingredient_key: string; position: number }[];
};

async function loadRecipes(): Promise<{ recipes: (Recipe & { sort: number })[]; dictionary: Map<string, Ingredient> }> {
  const supabase = await createClient();
  const [{ data: rows, error }, { data: ingredients, error: dictError }] = await Promise.all([
    supabase
      .from("recipes")
      .select("code, name, category, sort, recipe_ingredients(ingredient_key, position)")
      .order("sort")
      .returns<RecipeRow[]>(),
    supabase.from("ingredients").select("key, aliases, substitutes").returns<Ingredient[]>(),
  ]);
  if (error || dictError) throw new Error(`레시피를 불러오지 못했어요: ${(error ?? dictError)?.code}`);

  const recipes = rows.map((row) => ({
    code: row.code,
    name: row.name,
    category: row.category,
    sort: row.sort,
    ingredients: [...row.recipe_ingredients].sort((a, b) => a.position - b.position).map((i) => i.ingredient_key),
  }));
  return { recipes, dictionary: new Map(ingredients.map((i) => [i.key, i])) };
}

async function loadStock(householdId: string): Promise<StockItem[]> {
  const items = await getHouseholdItems(householdId);
  return items.map(({ name, storage, expires_on }) => ({ name, storage, expires_on }));
}

export type RecipeListRow = Pick<Recipe, "code" | "name" | "category"> & {
  have: number;
  total: number;
  /** 곧 기한인 재고를 쓰는지 ("곧 기한 재료" 꼬리표, S16) */
  soon: boolean;
};

async function matchAll(householdId: string) {
  const [{ recipes, dictionary }, stock] = await Promise.all([loadRecipes(), loadStock(householdId)]);
  const today = todayKst();
  return recipes.map((recipe) => {
    const match = matchRecipe(recipe, dictionary, stock);
    return {
      sort: recipe.sort,
      missing: match.missing.length,
      row: {
        code: recipe.code,
        name: recipe.name,
        category: recipe.category,
        have: match.have.length,
        total: recipe.ingredients.length,
        soon: soonNames(match, today).length > 0,
      } satisfies RecipeListRow,
    };
  });
}

/** 전체 레시피 (recipes.md 순서) + 있는 재료 n/m (S14) */
export async function getRecipeList(householdId: string): Promise<RecipeListRow[]> {
  return (await matchAll(householdId)).map((r) => r.row);
}

/**
 * 만들 수 있어요 (S16, decisions.md D17): 재료가 다 있거나 1개만 없는 요리.
 * 많이 갖춘 순 = 없는 재료 적은 순 → 있는 재료 많은 순 → 곧 기한 재료를 쓰는 요리 먼저 [가정] → recipes.md 순서
 */
export async function getCookableRecipes(householdId: string): Promise<RecipeListRow[]> {
  const all = await matchAll(householdId);
  return all
    .filter((r) => r.missing <= 1 && r.row.have > 0)
    .sort(
      (a, b) =>
        a.missing - b.missing ||
        b.row.have - a.row.have ||
        Number(b.row.soon) - Number(a.row.soon) ||
        a.sort - b.sort,
    )
    .map((r) => r.row);
}

export type RecipeDetail = Pick<Recipe, "code" | "name"> &
  RecipeMatch & {
    /** 곧 기한인 재고 이름 ("곧 기한인 두부·애호박을 쓸 수 있어요", S16) */
    soon: string[];
  };

/** 레시피 상세: 있는 재료(맞춘 재고)와 없는 재료(대체 재료). 없는 레시피면 null */
export async function getRecipeDetail(householdId: string, code: string): Promise<RecipeDetail | null> {
  const [{ recipes, dictionary }, stock] = await Promise.all([loadRecipes(), loadStock(householdId)]);
  const recipe = recipes.find((r) => r.code === code);
  if (!recipe) return null;
  const match = matchRecipe(recipe, dictionary, stock);
  return { code: recipe.code, name: recipe.name, ...match, soon: soonNames(match, todayKst()) };
}

/** 만드는 법: 유튜브에서 "<요리 이름> 레시피" 검색 (decisions.md D17, 링크는 저장하지 않음) */
export function youtubeSearchUrl(name: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} 레시피`)}`;
}
