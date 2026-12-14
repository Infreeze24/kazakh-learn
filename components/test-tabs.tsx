"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SUBTABS = [
  { href: "/test", label: "Свободный", hint: "слова и сложность на выбор" },
  { href: "/test/today", label: "Ежедневный", hint: "что пора повторить сегодня" },
];

/** Подвкладки раздела «Тест». */
export function TestTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Вид теста" className="grid grid-cols-2 gap-2 sm:max-w-lg">
      {SUBTABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className="choice flex-col !items-start !gap-0"
          aria-current={pathname === tab.href ? "page" : undefined}
        >
          <span className="font-display text-base font-semibold">{tab.label}</span>
          <span className="text-xs text-muted">{tab.hint}</span>
        </Link>
      ))}
    </nav>
  );
}
