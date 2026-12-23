"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./components";

export type DropdownOption = { value: string; label: string };

/**
 * 문장 속에서 누르는 드롭다운 (Figma Sentence button · Dropdown list).
 * 누르면 버튼 바로 아래에 목록이 떠서 뒤의 내용을 밀지 않는다. 고르거나 바깥을 누르거나 Esc 를 누르면 닫힌다.
 */
export function Dropdown({
  label,
  text,
  value,
  options,
  open,
  onOpenChange,
  onChange,
}: {
  /** 화면을 읽어 주는 도구가 읽을 이름: "모두의 구분" */
  label: string;
  /** 버튼에 보이는 말: "냉장으로" */
  text: string;
  value: string | null;
  options: DropdownOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // 열리면 고른 것(없으면 첫 번째)으로 초점을 옮겨 화살표 키로 고를 수 있게 한다
  useEffect(() => {
    if (!open) return;
    const items = list.current?.querySelectorAll<HTMLElement>("[role=option]");
    const on = list.current?.querySelector<HTMLElement>("[aria-selected=true]");
    (on ?? items?.[0])?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) onOpenChange(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, onOpenChange]);

  function close() {
    onOpenChange(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function pick(next: string) {
    onChange(next);
    close();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLUListElement>) {
    const items = [...(list.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      items[Math.max(0, Math.min(items.length - 1, to))]?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (options[at]) pick(options[at].value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      onOpenChange(false);
    }
  }

  return (
    <span ref={box} className="relative inline-flex">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${text}`}
        onClick={() => onOpenChange(!open)}
        className={`inline-flex min-h-11 items-center gap-1 rounded-24 border border-icon-gray-600 py-1 pr-3 pl-4 text-left font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 ${
          open ? "bg-background-gray-100" : "bg-background-gray-0 hover:bg-background-gray-50"
        }`}
      >
        {text}
        <Icon name={open ? "keyboard_arrow_up" : "keyboard_arrow_down"} className="text-icon-gray-600" />
      </button>
      {open && (
        <ul
          ref={list}
          role="listbox"
          aria-label={label}
          onKeyDown={onKeyDown}
          className="absolute top-full left-0 z-30 mt-1 w-max min-w-full rounded-12 border border-border-gray-200 bg-background-gray-0 p-1 shadow-level-2"
        >
          {options.map((o) => {
            const on = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={on}
                tabIndex={-1}
                onClick={() => pick(o.value)}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-8 px-3 text-body-1 hover:bg-background-gray-50 active:bg-background-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700 ${
                  on ? "font-semibold text-primary-800" : "font-medium text-font-gray-900"
                }`}
              >
                <span className="flex-1 whitespace-nowrap">{o.label}</span>
                <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center">
                  {on && <Icon name="check" size={20} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </span>
  );
}
