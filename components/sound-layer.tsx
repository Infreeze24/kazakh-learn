"use client";

import { useEffect } from "react";
import { getSetting } from "@/lib/settings";
import { playClick, playFlute } from "@/lib/sound";

// Слушает нажатия на всём сайте и играет звук по настройке «Звук».
// Ничего не рисует.
export function SoundLayer() {
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const mode = getSetting("sound");
      if (mode === "off" || !(event.target instanceof Element)) return;

      const el = event.target.closest(
        "a[href], button, [data-note], input[type=checkbox]",
      );
      if (!el) return;

      if (mode === "keys") {
        playClick();
        return;
      }

      // Флейта. У вкладок номер ноты задан явно (data-note).
      const note = el.getAttribute("data-note");
      if (note !== null) {
        playFlute(Number(note));
      } else if (el.matches("a[href]")) {
        // Ссылки на странице: каждая следующая — нота выше
        const links = Array.from(document.querySelectorAll("main a[href]"));
        playFlute(Math.max(0, links.indexOf(el)));
      } else {
        playFlute(-1); // обычные кнопки — одна низкая нота
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (getSetting("sound") !== "keys" || event.repeat) return;
      const t = event.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) {
        playClick(event.key === " " || event.key === "Enter");
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
