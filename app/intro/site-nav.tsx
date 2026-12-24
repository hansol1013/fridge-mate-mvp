"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../components";
import { LogoHorizontal } from "../logo";
import { button, focusRing } from "../ui";
import { container } from "./section-head";
import { StartLink } from "./start-link";

// L-0 위 고정 막대 + 휴대폰 아래 고정 버튼

const MENU = [
  { href: "#care", label: "재료 챙기기" },
  { href: "#cook", label: "요리와 장보기" },
  { href: "#faq", label: "자주 묻는 질문" },
];

const scrollerOf = (el: HTMLElement | null) => el?.closest<HTMLElement>("[data-intro-scroll]") ?? null;

export function SiteNav() {
  const ref = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // 이 화면은 창이 아니라 바깥 상자가 스크롤된다
  useEffect(() => {
    const box = scrollerOf(ref.current);
    if (!box) return;
    const update = () => setScrolled(box.scrollTop > 0);
    update();
    box.addEventListener("scroll", update, { passive: true });
    return () => box.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      className={`sticky top-0 z-30 border-b bg-background-gray-0 pt-[env(safe-area-inset-top)] transition-colors duration-200 ${
        scrolled || open ? "border-border-gray-200" : "border-transparent"
      }`}
    >
      <div className={`${container} flex h-header items-center gap-2 lg:grid lg:h-20 lg:grid-cols-[1fr_auto_1fr]`}>
        <a
          href="#top"
          aria-label="프리지메이트, 맨 위로"
          onClick={() => setOpen(false)}
          className={`mr-auto flex min-h-11 w-fit items-center rounded-8 ${focusRing}`}
        >
          <LogoHorizontal className="h-6 lg:h-8" />
        </a>

        <nav aria-label="랜딩 메뉴" className="hidden lg:block">
          <ul className="flex gap-8">
            {MENU.map((m) => (
              <li key={m.href}>
                <a
                  href={m.href}
                  className={`flex min-h-11 items-center rounded-8 text-label-l font-medium text-font-gray-900 hover:text-primary-800 ${focusRing}`}
                >
                  {m.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <StartLink
          testId="intro-start-nav"
          className={button(
            "primary",
            "sm",
            "relative justify-self-end after:absolute after:-inset-1 after:content-[''] lg:h-12 lg:px-8 lg:text-label-l",
          )}
        />
        <button
          ref={toggle}
          type="button"
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={open}
          aria-controls="intro-menu"
          onClick={() => setOpen(!open)}
          className={`-mr-2 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 lg:hidden ${focusRing}`}
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>

      <nav
        id="intro-menu"
        aria-label="랜딩 메뉴"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-border-gray-200 bg-background-gray-0 shadow-level-2 lg:hidden"
      >
        <ul className={`${container} flex flex-col py-2`}>
          {MENU.map((m) => (
            <li key={m.href}>
              <a
                href={m.href}
                onClick={() => setOpen(false)}
                className={`flex min-h-12 items-center rounded-8 text-label-l font-medium text-font-gray-900 ${focusRing}`}
              >
                {m.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

/** 휴대폰 아래 고정 [시작하기]. 마지막 칸의 같은 버튼이 보이는 동안은 숨는다 */
export function BottomStart() {
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const last = document.getElementById("intro-last-start");
    if (!last) return;
    const io = new IntersectionObserver(([entry]) => setCovered(entry.isIntersecting));
    io.observe(last);
    return () => io.disconnect();
  }, []);

  return (
    <div
      inert={covered}
      className={`fixed inset-x-0 bottom-0 z-20 bg-background-gray-0 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-level-1 transition-transform duration-200 lg:hidden ${
        covered ? "translate-y-full" : ""
      }`}
    >
      <div className="mx-auto max-w-2xl">
        <StartLink testId="intro-start-bar" className={button("primary", "md", "w-full")} />
      </div>
    </div>
  );
}
