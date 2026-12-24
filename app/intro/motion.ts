"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// 랜딩(/intro)의 움직임 도구. 화면에 보일 때만 움직이고, 움직임 줄이기 설정이면 결과 장면으로 멈춘다.

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const m = window.matchMedia(REDUCED);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}
export function useReduced() {
  return useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => false);
}

/** 이만큼 보이면 움직이기 시작한다 (스토리보드: 35%) */
const VISIBLE = 0.35;

/** 되풀이하는 장면. steps: 각 단계가 시작되는 시각(ms), 마지막 단계가 결과 장면. steps 는 모듈 상수로 둔다 */
export function usePlayer(steps: readonly number[], loopMs = 5000) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let timers: number[] = [];
    let loop = 0;
    const stop = () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(loop);
    };
    const runOnce = () => {
      timers = steps.map((at, i) => window.setTimeout(() => setStep(i), at));
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        stop();
        if (!entry.isIntersecting) return;
        runOnce();
        loop = window.setInterval(runOnce, loopMs);
      },
      { threshold: VISIBLE },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, [reduced, steps, loopMs]);

  return { ref, step: reduced ? steps.length - 1 : step };
}

/** 한 번만 하는 움직임: 처음 보인 뒤로는 계속 true */
export function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const reduced = useReduced();
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: VISIBLE });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  return { ref, seen: seen || reduced };
}
