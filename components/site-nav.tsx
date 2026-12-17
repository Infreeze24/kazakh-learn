"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSetting } from "@/lib/settings";
import { GUEST_PAGES } from "@/lib/site";
import { playClick, playFlute } from "@/lib/sound";
import { SettingsDrawer } from "./settings-drawer";

// Вкладки-закладки над листом. data-note — номер ноты флейты по возрастанию.
const TABS = [
  { label: "Главная", href: "/", color: "var(--t1)" },
  { label: "Тексты", href: "/texts", color: "var(--t2)" },
  { label: "Слова", href: "/words", color: "var(--t3)" },
  { label: "Тест", href: "/test", color: "var(--t4)" },
];

// Для тех, кто ещё не вошёл
const ENTRY_TABS = [
  { label: "О сайте", href: "/welcome", color: "var(--t2)" },
  { label: "Вход", href: "/login", color: "var(--t1)" },
  { label: "Регистрация", href: "/register", color: "var(--t3)" },
];

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

const tabColor = (color: string) => ({ "--c": color }) as React.CSSProperties;

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const onLogin = GUEST_PAGES.includes(pathname);

  // Стрелки ← и → листают вкладки
  const router = useRouter();
  useEffect(() => {
    if (onLogin || open) return;
    const onKey = (event: KeyboardEvent) => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step || event.repeat || event.defaultPrevented) return;
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      // В поле стрелки двигают курсор; data-keep-page — место, откуда нельзя уйти
      // случайно (вопрос теста, карточка слова)
      const target = event.target as HTMLElement;
      if (target.closest?.("input, textarea, select, [contenteditable]")) return;
      if ([...document.querySelectorAll("[data-keep-page]")].some((el) => el.checkVisibility())) return;

      const now = TABS.findIndex((tab) => tab.href && isCurrent(pathname, tab.href));
      const next = now + step;
      const href = TABS[next]?.href;
      if (now < 0 || !href) return; // дальше вкладок нет
      event.preventDefault();
      const sound = getSetting("sound");
      if (sound === "flute") playFlute(next);
      if (sound === "keys") playClick();
      router.push(href);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onLogin, open, pathname, router]);

  return (
    <>
      <div className="mb-3 flex items-end justify-between gap-3 px-1">
        <Link href="/" className="logo" lang="kk">
          <svg className="santa-hat" viewBox="0 0 60 46" aria-hidden="true">
            <path d="M8 36C10 14 26 3 40 6c9 2 13 10 14 20-6-5-10-5-13-3 3 4 4 8 4 13Z" fill="#d5303a" stroke="#8f1a24" strokeWidth="1.5" />
            <path d="M36 12c-9 3-14 11-15 23" fill="none" stroke="#a8222c" strokeWidth="2" strokeLinecap="round" />
            <rect x="3" y="33" width="47" height="11" rx="5.5" fill="#fff" stroke="#b9c6d2" strokeWidth="1.5" />
            <circle cx="54" cy="28" r="5.5" fill="#fff" stroke="#b9c6d2" strokeWidth="1.5" />
          </svg>
          {/* Росток над ө — как на значке сайта */}
          <svg className="logo-leaves" viewBox="15 5 37 21" aria-hidden="true">
            <path d="M32 26C31.7 22.6 31.8 19.8 32.6 16.8" fill="none" stroke="#6dbb3c" strokeWidth="3.2" />
            <path d="M32.4 17.6C33.8 9.4 41.8 5.8 50.6 7.8C48.6 16.2 41 20.4 32.4 17.6Z" fill="#6dbb3c" />
            <path d="M32.6 17.8C30.6 10.6 23.4 8.4 15.8 10.4C17.8 17.2 25 20.8 32.6 17.8Z" fill="#6dbb3c" />
          </svg>
          Сөзбақ
        </Link>
        {onLogin ? (
          <span className="on-desk -rotate-2 font-hand text-xl leading-none text-muted" lang="kk">
            сөздік дәптер
          </span>
        ) : (
          <Link
            href="/account"
            className="account-link on-desk font-hand text-xl leading-none text-muted"
            aria-current={pathname === "/account" ? "page" : undefined}
          >
            аккаунт
          </Link>
        )}
      </div>

      <nav className="tabs" aria-label="Разделы">
        {onLogin ? (
          <>
            {ENTRY_TABS.map((tab, i) => (
              <Link
                key={tab.href}
                href={tab.href}
                className="tab tone"
                style={tabColor(tab.color)}
                aria-current={pathname === tab.href ? "page" : undefined}
                data-note={i}
              >
                {tab.label}
              </Link>
            ))}
          </>
        ) : (
          TABS.map((tab, i) =>
            tab.href ? (
              <Link
                key={tab.label}
                href={tab.href}
                className="tab tone"
                style={tabColor(tab.color)}
                aria-current={isCurrent(pathname, tab.href) ? "page" : undefined}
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
