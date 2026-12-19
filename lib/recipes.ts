import "server-only";
import { type Ingredient, type Recipe, type RecipeMatch, type StockItem, matchRecipe } from "./recipe-match";
import { getHouseholdItems } from "./server-items";
import { createClient } from "./supabase/server";

// 레시피 불러오기 (slices.md S14). 레시피는 모든 가구가 같은 목록을 읽기만 한다 (RLS: 로그인한 사람 읽기).
// 맞추기는 내 가구의 냉장고 재료(다 쓰거나 버리거나 지운 재료 빼고)로 한다.

type RecipeRow = {
  code: string;
  name: string;
  category: Recipe["category"];
  recipe_ingredients: { ingredient_key: string; position: number }[];
};

async function loadRecipes(): Promise<{ recipes: Recipe[]; dictionary: Map<string, Ingredient> }> {
  const supabase = await createClient();
  const [{ data: rows, error }, { data: ingredients, error: dictError }] = await Promise.all([
    supabase
      .from("recipes")
      .select("code, name, category, recipe_ingredients(ingredient_key, position)")
      .order("sort")
      .returns<RecipeRow[]>(),
    supabase.from("ingredients").select("key, aliases, substitutes").returns<Ingredient[]>(),
  ]);
  if (error || dictError) throw new Error(`레시피를 불러오지 못했어요: ${(error ?? dictError)?.code}`);

  const recipes = rows.map((row) => ({
    code: row.code,
    name: row.name,
    category: row.category,
    ingredients: [...row.recipe_ingredients].sort((a, b) => a.position - b.position).map((i) => i.ingredient_key),
  }));
  return { recipes, dictionary: new Map(ingredients.map((i) => [i.key, i])) };
}

async function loadStock(householdId: string): Promise<StockItem[]> {
  const items = await getHouseholdItems(householdId);
  return items.map(({ name, storage, expires_on }) => ({ name, storage, expires_on }));
}

export type RecipeListRow = Pick<Recipe, "code" | "name" | "category"> & { have: number; total: number };

/** 전체 레시피 (recipes.md 순서) + 있는 재료 n/m */
export async function getRecipeList(householdId: string): Promise<RecipeListRow[]> {
  const [{ recipes, dictionary }, stock] = await Promise.all([loadRecipes(), loadStock(householdId)]);
  return recipes.map((recipe) => {
    const { have } = matchRecipe(recipe, dictionary, stock);
    return { code: recipe.code, name: recipe.name, category: recipe.category, have: have.length, total: recipe.ingredients.length };
  });
}

/** 레시피 상세: 있는 재료(맞춘 재고)와 없는 재료(대체 재료). 없는 레시피면 null */
export async function getRecipeDetail(
  householdId: string,
  code: string,
): Promise<(Pick<Recipe, "code" | "name"> & RecipeMatch) | null> {
  const [{ recipes, dictionary }, stock] = await Promise.all([loadRecipes(), loadStock(householdId)]);
  const recipe = recipes.find((r) => r.code === code);
  if (!recipe) return null;
  return { code: recipe.code, name: recipe.name, ...matchRecipe(recipe, dictionary, stock) };
}

/** 만드는 법: 유튜브에서 "<요리 이름> 레시피" 검색 (decisions.md D17, 링크는 저장하지 않음) */
export function youtubeSearchUrl(name: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} 레시피`)}`;
}
