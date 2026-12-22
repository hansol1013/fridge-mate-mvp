"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { setFlash } from "@/lib/flash";
import { type GridIngredient, gridIngredients, isJamoOnly, matchesQuery } from "@/lib/ingredients";
import { type ViewItem, sortByExpiry } from "@/lib/inventory";
import { object } from "@/lib/korean";
import {
  addRecentSearch,
  getRecentSearch,
  getServerRecentSearch,
  subscribeRecentSearch,
} from "@/lib/recent-search";
import type { RecipeListRow } from "@/lib/recipes";
import { DDay, EmptyState, Icon, SectionHeader } from "../components";
import { RecipeRows } from "../recipes/cook-tabs";
import { addSearchToShopping, undoSearchShopping } from "../shopping/shopping-actions";
import { Toast, useToast } from "../toast";
import { badge, button, chip } from "../ui";

// 검색 (Figma S18 입력 전 48:1797 · 결과 있음 26:305 · 결과 없음 26:362)
//  - 집에 있어요: 우리 가구 냉장고 재료 (유통기한 빠른 순)
//  - 집에 없어요: 재료 사전과 전에 남긴 이름 중 지금 집에 없는 것 → "살 것에 담기"
//  - 요리(S20): 이름이 맞는 레시피 → 레시피 상세(있는 재료·없는 재료·대신 쓸 재료)
//  - 모두 없으면 입력한 이름을 그대로 살 것에 담을 수 있다

type ToastState = { text: string; actionLabel?: string; onAction?: () => void };

export function SearchView({
  items,
  previous,
  recipes,
  today,
  initialQuery,
  fromShopping,
}: {
  items: ViewItem[];
  previous: GridIngredient[];
  recipes: RecipeListRow[];
  today: string;
  initialQuery: string;
  fromShopping: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const recent = useSyncExternalStore(subscribeRecentSearch, getRecentSearch, getServerRecentSearch);
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useToast<ToastState>();
  const closeToast = useCallback(() => setToast(null), [setToast]);

  // 열 때마다 칸에 바로 커서, 떠나면 검색어를 비운다. 떠난 화면은 숨어 있다가 다시 나오므로(cacheComponents)
  // 비우지 않으면 다음에 열 때 최근 검색 대신 앞의 검색어가 남아 있다. 요리를 보고 뒤로 오면 주소의 검색어로 다시 보여 준다.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q") ?? "";
    // 찾던 결과를 다시 보는 중이면 자판이 결과를 가리지 않게 커서를 두지 않는다
    const timer = q ? setTimeout(() => setQuery(q)) : undefined;
    if (!q) inputRef.current?.focus();
    return () => {
      clearTimeout(timer);
      setQuery("");
    };
  }, []);

  const typed = query.trim();
  const home = typed ? sortByExpiry(items.filter((item) => matchesQuery(item.name, typed))) : [];
  const homeNames = new Set(items.map((item) => item.name.trim()));
  const dishes = typed ? recipes.filter((r) => matchesQuery(r.name, typed)) : [];
  const found = typed
    ? gridIngredients(previous).filter((g) => !homeNames.has(g.name) && matchesQuery(g.name, typed))
    : [];
  // 요리만 찾았고 요리 이름을 다 쓴 게 아니면(예: "참치" → 참치김치찌개) 쓴 이름을 재료로 살 것에 담을 수 있게 한다
  const asIngredient =
    dishes.length > 0 && !home.length && !found.length && !isJamoOnly(typed) && dishes.every((r) => r.name !== typed);
  const missing: { name: string }[] = asIngredient ? [{ name: typed }] : found;
  // 찾은 것이 없거나, 입력한 이름 하나만 집에 없는 경우 → 결과 없음 화면
  const none = home.length === 0 && dishes.length === 0 && missing.every((g) => g.name === typed);

  // 검색을 마쳤을 때(엔터·칸에서 나옴·지우기·담기)만 최근 검색어로 남긴다. 글자를 치는 중간은 남기지 않는다
  function finish(text = typed) {
    addRecentSearch(text);
    const params = new URLSearchParams();
    if (text) params.set("q", text);
    if (fromShopping) params.set("from", "shopping");
    window.history.replaceState(null, "", params.size ? `/search?${params}` : "/search");
  }

  const recipeQuery = new URLSearchParams({ from: "search", q: typed, ...(fromShopping && { via: "shopping" }) }).toString();

  function add(name: string) {
    finish();
    startTransition(async () => {
      const result = await addSearchToShopping(name).catch(() => ({ status: "failed" as const }));
      if (result.status === "failed") {
        setToast({ text: "저장하지 못했어요", actionLabel: "다시 시도", onAction: () => add(name) });
      } else if (result.status === "exists") {
        setToast({ text: "이미 살 것에 있어요" });
      } else if (fromShopping) {
        // 살 것에서 왔으면 살 것으로 돌아간다 (Figma 05 Flow SC-4)
        setFlash({ text: "살 것에 담았어요", undo: { kind: "search", id: result.id } });
        router.push("/shopping");
      } else {
        setToast({
          text: "살 것에 담았어요",
          onAction: async () => {
            const ok = await undoSearchShopping(result.id).catch(() => false);
            if (!ok) setToast({ text: "되돌리지 못했어요" });
          },
        });
      }
    });
  }

  return (
    <>
      <form
        role="search"
        className="relative flex items-center"
        onSubmit={(e) => {
          e.preventDefault();
          finish();
          inputRef.current?.blur(); // 휴대폰 자판을 내린다
        }}
      >
        <Icon name="search" size={20} className="pointer-events-none absolute left-3 text-icon-gray-700" />
        <input
          ref={inputRef}
          type="text"
          enterKeyHint="search"
          aria-label="재료나 요리 이름으로 찾기"
          placeholder="재료나 요리 이름으로 찾기"
          maxLength={50}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={() => finish()}
          className="h-12 w-full rounded-8 bg-background-gray-50 pr-12 pl-10 text-body-1 text-font-gray-900 placeholder:text-font-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-100"
        />
        {query && (
          <button
            type="button"
            aria-label="검색어 지우기"
            onClick={() => {
              finish();
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-1 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 focus-visible:outline-2 focus-visible:outline-primary-700"
          >
            <Icon name="cancel" />
          </button>
        )}
      </form>

      {!typed ? (
        recent.length > 0 && (
          <section data-testid="search-recent" className="flex flex-col gap-3">
            <SectionHeader title="최근 검색" />
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
              {recent.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    setQuery(word);
                    finish(word);
                  }}
                  className={chip(false)}
                >
                  {word}
                </button>
              ))}
            </div>
          </section>
        )
      ) : none ? (
        isJamoOnly(typed) ? (
          // 초성만 쳤는데 맞는 재료가 없음: 초성을 살 것에 담을 수는 없다 [가정 문구]
          <EmptyState
            testId="search-none"
            face="soon"
            title="찾는 재료가 없어요"
            description="재료 이름을 끝까지 써 보세요"
          />
        ) : (
          <EmptyState
            testId="search-none"
            face="soon"
            title="집에 없어요"
            description={`${object(typed)} 살 것에 담아 둘까요?`}
            action={
              <button type="button" disabled={pending} onClick={() => add(typed)} className={button("tonal", "md")}>
                살 것에 담기
              </button>
            }
          />
        )
      ) : (
        <>
          {home.length > 0 && (
            <section data-testid="search-home" className="flex flex-col gap-2">
              <SectionHeader title="집에 있어요" count={home.length} />
              <ul className="flex flex-col">
                {home.map((item) => (
                  <li key={item.key} className="flex min-h-14 items-center gap-2 py-3">
                    <span className="truncate text-body-1 font-medium text-font-gray-900">{item.name}</span>
                    <span className={`${badge} shrink-0`}>{item.storage}</span>
                    <span className="ml-auto shrink-0">
                      <DDay expiresOn={item.expires_on} today={today} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {missing.length > 0 && (
            <section data-testid="search-missing" className="flex flex-col gap-2">
              <SectionHeader title="집에 없어요" count={missing.length} />
              <ul className="flex flex-col">
                {missing.map((g) => (
                  <li key={g.name} className="flex min-h-14 items-center justify-between gap-3 py-2">
                    <span className="truncate text-body-1 font-medium text-font-gray-900">{g.name}</span>
                    <button
                      type="button"
                      disabled={pending}
                      aria-label={`${g.name} 살 것에 담기`}
                      onClick={() => add(g.name)}
                      className={button("tonal", "sm", "shrink-0 px-4")}
                    >
                      살 것에 담기
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {dishes.length > 0 && (
            <section data-testid="search-recipes" className="flex flex-col gap-2">
              <SectionHeader title="요리" count={dishes.length} />
              <RecipeRows rows={dishes} query={recipeQuery} />
            </section>
          )}
        </>
      )}

      {toast && (
        <Toast
          key={toast.id}
          text={toast.text}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
          onClose={closeToast}
        />
      )}
    </>
  );
}
