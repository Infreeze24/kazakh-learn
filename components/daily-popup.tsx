"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SEEN_KEY } from "@/lib/daily-seen";
import { plural } from "@/lib/plural";
import { dayStart } from "@/lib/schedule";
import { dailyOfferAction } from "./daily-popup-action";

const DELAY = 1200; // сначала человек видит саму страницу

const today = () => String(dayStart(Date.now()));

function seenToday(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === today();
  } catch {
    return true; // запомнить негде — лучше не показывать, чем показывать каждый раз
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, today());
  } catch {}
}

/**
 * Окошко с приглашением на ежедневный тест. Выезжает один раз в день —
 * при первом открытии сайта на этом устройстве.
 */
export function DailyPopup() {
  const pathname = usePathname();
  const [offer, setOffer] = useState<{ left: number; started: boolean } | null>(null);
  // В разделе «Тест» не отвлекаем, а до входа предлагать нечего
  const quiet = /^\/(welcome|privacy|login|register|test)(\/|$)/.test(pathname);

  useEffect(() => {
    if (pathname === "/test/today") markSeen(); // уже пришёл сам
    if (quiet) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      if (document.hidden || seenToday()) return;
      timer = setTimeout(async () => {
        const answer = await dailyOfferAction().catch(() => null);
        if (gone || !answer || seenToday()) return;
        markSeen();
        if (answer.left > 0) setOffer(answer);
      }, DELAY);
    };
    check();
    // Вкладку не закрывали со вчера: проверяем, когда к ней вернулись
    document.addEventListener("visibilitychange", check);
    return () => {
      gone = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [pathname, quiet]);

  if (!offer || quiet) return null;
  const close = () => setOffer(null);
  return (
    <aside className="daily-pop tone" aria-label="Ежедневный тест" role="status">
      <div className="flex items-start justify-between gap-3">
        <p className="font-hand text-3xl leading-none text-accent">ежедневный тест</p>
        <button type="button" onClick={close} className="choice" aria-label="Закрыть">
          ✕
        </button>
      </div>
      <p className="text-ink">
        {offer.started ? "Осталось" : "Сегодня пора"} повторить{" "}
        <b className="font-display text-lg">
          {offer.left} {plural(offer.left, "слово", "слова", "слов")}
        </b>
        .
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/test/today" className="btn" onClick={close}>
          {offer.started ? "Продолжить" : "Пройти"}
        </Link>
        <button type="button" onClick={close} className="choice">
          Позже
        </button>
      </div>
    </aside>
  );
}
