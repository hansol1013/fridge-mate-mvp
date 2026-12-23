import { useCallback, useEffect, useRef } from "react";

// 휴대폰의 뒤로 가기를 화면 속 뒤로와 똑같이 움직이게 한다 (docs/06 S24, slices.md S24 ③).
// 한 주소 안에서 단계가 바뀌는 화면은 뒤로 가기를 누르면 화면 밖으로 나가 버린다.
// 그래서 방문 기록에 같은 주소를 하나 더 쌓아 두고(guard), 그것이 빠지면 onBack 을 부른다.

const guarded = () => window.history.state?.fmGuard === true;

/**
 * step: 뒤로 가기를 받을 단계 이름. null 이면 받지 않는다(원래대로 앞 화면으로 간다).
 * onBack 이 false 를 돌려주면 뒤로 가지 않는다(저장하는 중). 쌓아 둔 것을 다시 쌓는다
 * 돌려주는 back(then): 화면 속 단추로 뒤로 갈 때 쓴다. 쌓아 둔 것을 빼고 then(없으면 onBack)을 부른다
 */
export function usePhoneBack(step: string | null, onBack: () => void | false) {
  const handler = useRef(onBack);
  const once = useRef<(() => void) | null>(null);
  // 단추를 빠르게 두 번 눌러도 한 번만 뒤로 간다
  const going = useRef(false);
  useEffect(() => {
    handler.current = onBack;
  });

  useEffect(() => {
    if (step === null) return;
    going.current = false;
    const here = window.location.href;
    if (!guarded()) window.history.pushState({ fmGuard: true }, "", here);
    function onPopState() {
      going.current = false;
      // 다른 화면으로 간 것이면 건드리지 않는다
      if (guarded() || window.location.href !== here) return;
      const run = once.current ?? handler.current;
      once.current = null;
      if (run() === false) window.history.pushState({ fmGuard: true }, "", here);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [step]);

  return useCallback((then?: () => void) => {
    if (going.current) return;
    if (guarded()) {
      going.current = true;
      once.current = then ?? null;
      window.history.back();
    } else {
      (then ?? handler.current)();
    }
  }, []);
}

/** 이 주소로 오기 전에 보던 화면으로 돌아간다 */
export function leaveToPrevious() {
  window.history.go(guarded() ? -2 : -1);
}
