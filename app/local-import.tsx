"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import { clearItems, readItems } from "@/lib/local-items";
import { Notice } from "./notice";
import { button } from "./ui";
import { importLocalItems } from "./import-actions";

type Status =
  | { kind: "idle" }
  | { kind: "saving"; count: number }
  | { kind: "done"; count: number }
  | { kind: "failed"; count: number };

// 로그인 직후: 휴대폰에 있던 재료를 내 가구로 옮긴다 (slices.md S6)
// ① 옮길 재료 없음 ② 옮기는 중 ③ 옮김 완료 ④ 실패 (브라우저 재료는 지우지 않음)
export function LocalImport() {
  use(browser("옮길 재료는 이 브라우저의 localStorage에 있다."));

  const [status, setStatus] = useState<Status>(() => {
    const count = readItems().length;
    return count > 0 ? { kind: "saving", count } : { kind: "idle" };
  });
  const started = useRef(false);

  // 서버에 보내고, 끝난 뒤에만 상태를 바꾼다
  const save = useCallback(async () => {
    const items = readItems();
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
    setStatus({ kind: "saving", count: readItems().length });
    void save();
  }

  if (status.kind === "idle") return null;

  if (status.kind === "saving") {
    return (
      <Notice tone="info" testId="import-status">
        휴대폰에 있던 재료 {status.count}개를 저장하고 있어요
      </Notice>
    );
  }
  if (status.kind === "done") {
    return (
      <Notice tone="success" testId="import-status">
        {status.count}개를 저장했어요
      </Notice>
    );
  }
  return (
    <Notice
      tone="error"
      testId="import-status"
      action={
        <button type="button" onClick={retry} className={button("secondary", "sm")}>
          다시 시도
        </button>
      }
    >
      저장하지 못했어요
    </Notice>
  );
}
