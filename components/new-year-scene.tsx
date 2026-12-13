"use client";

import { useEffect, useRef } from "react";
import { useSetting } from "@/lib/settings";

const BLINK_MS = 1400;

// Новогодний фон «Ұлпа». Лес — готовая картинка под каждую тему (app/winter.css),
// поверх два слоя огоньков. Мигают они редкими переключениями, а не плавной
// анимацией: так видеокарта почти всё время отдыхает.
export function NewYearScene() {
  const bg = useSetting("bg");
  const motion = useSetting("motion");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still =
      motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (bg !== "ulpa" || still) {
      delete el.dataset.blink;
      return;
    }
    let odd = false;
    const timer = setInterval(() => {
      if (document.hidden) return;
      odd = !odd;
      el.dataset.blink = odd ? "a" : "b";
    }, BLINK_MS);
    return () => clearInterval(timer);
  }, [bg, motion]);

  return (
    <div className="scene scene-ulpa" ref={root}>
      <div className="ny-lights ny-lights-a" />
      <div className="ny-lights ny-lights-b" />
      <div className="ny-garland" />
    </div>
  );
}
