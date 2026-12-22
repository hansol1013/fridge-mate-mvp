"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import { clearItems, readItemsToImport } from "@/lib/local-items";
import { BottomCta, EmptyState, type MascotFace } from "./components";
import { button } from "./ui";
import { importLocalItems } from "./import-actions";

type Status =
  | { kind: "idle" }
  | { kind: "saving"; count: number }
  | { kind: "done"; count: number }
  | { kind: "failed"; count: number };

// 로그인 직후: 휴대폰에 있던 재료를 내 가구로 옮긴다 (slices.md S6)
// ① 옮길 재료 없음 ② 옮기는 중 ③ 옮김 완료 ④ 실패 (브라우저 재료는 지우지 않음)
export function LocalImport({ householdName }: { householdName: string }) {
  use(browser("옮길 재료는 이 브라우저의 localStorage에 있다."));

  const [status, setStatus] = useState<Status>(() => {
    const count = readItemsToImport().length;
    return count > 0 ? { kind: "saving", count } : { kind: "idle" };
  });
  const started = useRef(false);

  // 서버에 보내고, 끝난 뒤에만 상태를 바꾼다
  const save = useCallback(async () => {
    const items = readItemsToImport();
    if (items.length === 0) return;
    let result: Awaited<ReturnType<typeof importLocalItems>> = { ok: false };
    try {
      result = await importLocalItems(items);
    } catch {
      // 네트워크 오류도 실패로 보여 준다
    }
    if (result.ok) {
      clearItems();
      setStatus({ kind: "done", count: result.count });
    } else {
      setStatus({ kind: "failed", count: items.length });
    }
  }, []);

  // 처음 열 때 한 번 자동으로 옮긴다 (시작 상태가 이미 "옮기는 중")
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void save();
  }, [save]);

  function retry() {
    setStatus({ kind: "saving", count: readItemsToImport().length });
    void save();
  }

  if (status.kind === "idle") return null;

  // S6 재료 옮기기 (Figma 50:2340 옮기는 중 · 40:1341 완료 · 50:2357 실패): 화면 전체
  if (status.kind === "saving") {
    return (
      <ImportScreen
        face="default"
        title={`휴대폰에 있던 재료 ${status.count}개를 저장하고 있어요`}
        description="잠시만 기다려 주세요. 화면을 닫지 마세요."
      />
    );
  }
  if (status.kind === "done") {
    return (
      <ImportScreen
        face="fresh"
        title={`재료 ${status.count}개를 저장했어요`}
        description={`휴대폰에 남긴 재료를 ${householdName} 냉장고로 옮겼어요. 이제 가족 모두 같이 볼 수 있어요.`}
        action={
          <button type="button" onClick={() => setStatus({ kind: "idle" })} className={button("primary", "md", "w-full")}>
            냉장고
          </button>
        }
      />
    );
  }
  return (
    <ImportScreen
      face="soon"
      title="저장하지 못했어요"
      description="휴대폰에 있는 재료는 그대로 있어요. 다시 시도해 주세요."
      action={
        <button type="button" onClick={retry} className={button("primary", "md", "w-full")}>
          다시 시도
        </button>
      }
    />
  );
}

// 앱 영역을 덮는 화면: 가운데 캐릭터 + 제목 + 설명, 아래 버튼
function ImportScreen({
  face,
  title,
  description,
  action,
}: {
  face: MascotFace;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-30 flex justify-center bg-background-gray-0 md:bg-background-gray-100">
      <div
        role="status"
        className="flex w-full max-w-md flex-col bg-background-gray-0 md:shadow-level-2"
      >
        <div className="flex flex-1 flex-col items-center justify-center pb-12">
          <EmptyState testId="import-status" face={face} title={title} description={description} />
        </div>
        {action && <BottomCta>{action}</BottomCta>}
      </div>
    </div>
  );
}
