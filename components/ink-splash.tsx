"use client";

import { useEffect } from "react";
import { getSetting } from "@/lib/settings";

const DROPS = 10;
const TIME = 520; // мс

const random = (from: number, to: number) => from + Math.random() * (to - from);

function splash(x: number, y: number, color: string) {
  const box = document.createElement("div");
  box.className = "ink-splash";
  box.setAttribute("aria-hidden", "true");
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  box.style.color = color;

  const flights = Array.from({ length: DROPS }, (_, i) => {
    const drop = document.createElement("span");
    const size = random(3, 8);
    drop.style.width = drop.style.height = `${size}px`;
    box.append(drop);
    // Капли летят по кругу, но не строго через равные промежутки
    const angle = ((i + random(-0.35, 0.35)) / DROPS) * 360;
    const far = random(20, 46);
    const at = (distance: number, stretch: number) =>
      `translate(-50%, -50%) rotate(${angle}deg) translateX(${distance}px) scale(${stretch}, ${1 / stretch})`;
    return [drop, at(4, 1), at(far * 0.75, 1.7), at(far, 1)] as const;
  });
  document.body.append(box);

  const done = flights.map(
    ([drop, start, middle, end]) =>
      drop.animate(
        [
          // Вылетает быстро и вытягивается, потом замедляется и тает
          { transform: start, opacity: 1, easing: "ease-out" },
          { transform: middle, opacity: 1, offset: 0.4, easing: "ease-out" },
          { transform: end, opacity: 0 },
        ],
        { duration: TIME * random(0.8, 1), fill: "forwards" },
      ).finished,
  );
  Promise.allSettled(done).then(() => box.remove());
}

/** Брызги чернил при нажатии на главные кнопки. Слушает весь сайт, само ничего не рисует. */
export function InkSplash() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const button = event.target instanceof Element ? event.target.closest(".btn") : null;
      if (!button) return;
      if (getSetting("motion") === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // detail === 0 — нажали клавишей Enter: курсора нет, брызгаем из середины кнопки
      const box = button.getBoundingClientRect();
      const [x, y] =
        event.detail === 0
          ? [box.x + box.width / 2, box.y + box.height / 2]
          : [event.clientX, event.clientY];
      splash(x, y, getComputedStyle(button).color);
    };
    // true — узнаём о нажатии раньше, чем кнопка исчезнет со страницы
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
