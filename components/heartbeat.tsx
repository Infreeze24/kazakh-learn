"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { GUEST_PAGES } from "@/lib/site";

/** Пока вкладка открыта и видна, раз в минуту сообщает серверу, что человек здесь. */
export function Heartbeat() {
  const guest = GUEST_PAGES.includes(usePathname());

  useEffect(() => {
    if (guest) return;
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/ping", { method: "POST", redirect: "manual" }).catch(() => {}); // нет сети — не страшно
    };
    ping();
    const timer = setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [guest]);

  return null;
}
