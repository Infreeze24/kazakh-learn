"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Обновляет цифры каждые 30 секунд, пока вкладка видна. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30_000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
