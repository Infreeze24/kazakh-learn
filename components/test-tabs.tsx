"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SUBTABS: { href: string; label: string; hint: string; note?: string }[] = [
  { href: "/test", label: "Свободный", hint: "слова и сложность на выбор" },
  { href: "/test/today", label: "Ежедневный", hint: "что пора повторить сегодня" },
  { href: "/test/wordle", label: "Вордл", hint: "угадай слово по буквам", note: "для продвинутых" },
];

/** Подвкладки раздела «Тест». */
export function TestTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Вид теста" className="grid grid-cols-3 gap-2">
      {SUBTABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className="choice relative min-w-0 flex-col !gap-0 max-sm:!px-1 sm:!items-start"
          aria-current={pathname === tab.href ? "page" : undefined}
        >
          {tab.note && (
            <span className="absolute -top-5 right-0 -rotate-2 whitespace-nowrap font-hand text-lg leading-none text-accent">
              {tab.note}
            </span>
          )}
          <span className="font-display text-sm font-semibold sm:text-base">{tab.label}</span>
          <span className="hidden text-xs text-muted sm:inline">{tab.hint}</span>
        </Link>
      ))}
    </nav>
  );
}
