"use client";

import { useEffect, useRef } from "react";

// 랜딩 스크롤 움직임을 한곳에서 돌린다. 모양은 globals.css "랜딩 스크롤 움직임".
//  - data-reveal="up|pop|phone|side": 아래에서 처음 들어올 때 한 번 나타난다. --d 는 늦추는 시간
//  - data-scrub="grow|print": 스크롤한 만큼 --p 가 0→1 로 따라간다. 되감으면 되돌아간다
// 자바스크립트가 없거나 움직임 줄이기면 아무것도 숨기지 않는다.

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** 요소 위쪽이 창의 어디(0 위~1 아래)에서 어디까지 올라오는 동안 움직이는지 */
const SCRUB: Record<string, [number, number]> = {
  grow: [1, 0.35],
  print: [0.7, 0.25],
};

export function ScrollMotion() {
  const anchor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = anchor.current?.closest<HTMLElement>("[data-intro-scroll]");
    if (!box) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let undo = () => {};

    const start = () => {
      undo();
      undo = () => {};
      if (reduce.matches) return;

      const reveals = [...box.querySelectorAll<HTMLElement>("[data-reveal]")];
      const waiting = new Set<HTMLElement>();
      const show = (el: HTMLElement) => {
        if (!waiting.delete(el)) return;
        el.setAttribute("data-shown", "");
        io.unobserve(el);
        // 상황 카드의 양옆은 가운데 카드와 함께 나온다. 좁은 화면에서는 옆 카드가 화면 밖이라 혼자서는 못 나온다
        el.parentElement?.querySelectorAll<HTMLElement>(':scope > [data-reveal="side"]').forEach(show);
      };
      const io = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) if (isIntersecting) show(target as HTMLElement);
        },
        { root: box, rootMargin: "0px 0px -12% 0px" },
      );
      // 지금 보이는 것과 지나온 것은 그대로 둔다. 보던 글자가 갑자기 사라지지 않게
      const bottom = window.innerHeight;
      for (const el of reveals) {
        if (el.hasAttribute("data-shown") || el.getBoundingClientRect().top < bottom) continue;
        el.setAttribute("data-armed", "");
        waiting.add(el);
        if (el.dataset.reveal !== "side") io.observe(el);
      }
      // 키보드로 옮겨 간 곳은 바로 보여 준다
      const onFocus = (e: FocusEvent) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>("[data-reveal]");
        if (el) show(el);
      };
      // 다 나타난 뒤에는 표시를 떼어 다시 움직이지 않게 한다
      const onEnd = (e: AnimationEvent) => {
        if (e.animationName.startsWith("reveal-")) (e.target as HTMLElement).removeAttribute("data-armed");
      };
      box.addEventListener("focusin", onFocus);
      box.addEventListener("animationend", onEnd);

      const scrubs = [...box.querySelectorAll<HTMLElement>("[data-scrub]")];
      let frame = 0;
      const draw = () => {
        frame = 0;
        const h = window.innerHeight;
        // 자리를 먼저 다 읽고 나서 쓴다. 움직이는 요소 자신이 아니라 부모 자리를 잰다
        const tops = scrubs.map((el) => (el.parentElement ?? el).getBoundingClientRect().top / h);
        // 빠르게 지나쳐 위로 넘어간 것은 움직임 없이 보여 준다
        const passed = [...waiting].filter((el) => el.getBoundingClientRect().bottom < 0);
        for (const el of passed) {
          waiting.delete(el);
          io.unobserve(el);
          el.removeAttribute("data-armed");
        }
        scrubs.forEach((el, i) => {
          const [from, to] = SCRUB[el.dataset.scrub ?? ""] ?? [1, 0];
          el.style.setProperty("--p", clamp01((from - tops[i]) / (from - to)).toFixed(3));
        });
      };
      const request = () => {
        frame ||= requestAnimationFrame(draw);
      };
      draw();
      box.addEventListener("scroll", request, { passive: true });
      window.addEventListener("resize", request);

      undo = () => {
        io.disconnect();
        cancelAnimationFrame(frame);
        box.removeEventListener("scroll", request);
        box.removeEventListener("focusin", onFocus);
        box.removeEventListener("animationend", onEnd);
        window.removeEventListener("resize", request);
        reveals.forEach((el) => el.removeAttribute("data-armed"));
        scrubs.forEach((el) => el.style.removeProperty("--p"));
      };
    };

    start();
    reduce.addEventListener("change", start);
    return () => {
      reduce.removeEventListener("change", start);
      undo();
    };
  }, []);

  return <div ref={anchor} hidden />;
}
