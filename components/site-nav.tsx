"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SettingsDrawer } from "./settings-drawer";

// Вкладки-закладки над листом. data-note — номер ноты флейты по возрастанию.
const TABS = [
  { label: "Главная", href: "/", color: "var(--t1)" },
  { label: "Тексты", href: "/texts", color: "var(--t2)" },
  { label: "Слова", href: null, color: "var(--t3)" },
  { label: "Тест", href: null, color: "var(--t4)" },
];

const tabColor = (color: string) => ({ "--c": color }) as React.CSSProperties;

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const onLogin = pathname === "/login";

  const isCurrent = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <div className="mb-3 flex items-end justify-between gap-3 px-1">
        <Link href="/" className="font-display text-2xl font-bold leading-none text-ink">
          kazakh<span className="text-accent">·</span>learn
        </Link>
        <span className="-rotate-2 font-hand text-xl leading-none text-muted" lang="kk">
          сөздік дәптер
        </span>
      </div>

      <nav className="tabs" aria-label="Разделы">
        {onLogin ? (
          <span className="tab tone" aria-current="page">
            Вход
          </span>
        ) : (
          TABS.map((tab, i) =>
            tab.href ? (
              <Link
                key={tab.label}
                href={tab.href}
                className="tab tone"
                style={tabColor(tab.color)}
                aria-current={isCurrent(tab.href) ? "page" : undefined}
                data-note={i}
              >
                {tab.label}
              </Link>
            ) : (
              <span
                key={tab.label}
                className="tab tone"
                style={tabColor(tab.color)}
                aria-disabled="true"
                title="Скоро"
                data-note={i}
              >
                {tab.label}
              </span>
            ),
          )
        )}

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="tab tone ml-auto"
          style={tabColor("var(--t5)")}
          aria-expanded={open}
          aria-haspopup="dialog"
          data-note={TABS.length}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 9 9c0-1.7-1.3-3-3-3h-2.2a2.3 2.3 0 0 1-1.6-3.9A1.3 1.3 0 0 0 13.3 3Z" />
            <circle cx="7.5" cy="11.5" r="1" />
            <circle cx="10.5" cy="7.5" r="1" />
            <circle cx="8.5" cy="15.5" r="1" />
          </svg>
          <span className="hidden sm:inline">Оформление</span>
          <span className="sr-only sm:hidden">Оформление</span>
        </button>
      </nav>

      <SettingsDrawer open={open} onClose={close} showLogout={!onLogin} />
    </>
  );
}
