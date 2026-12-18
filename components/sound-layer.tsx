"use client";

import { useEffect } from "react";
import { getSetting } from "@/lib/settings";
import { playTap } from "@/lib/sound";

// Всё, на что можно нажать: ссылки, кнопки, «подробнее», подписи у галочек, выбор файла
const PRESSABLE =
  "a[href], button, summary, label, select, [role=button], [data-note], input[type=checkbox], input[type=radio], input[type=file]";

/** Номер ноты: у вкладок задан явно, ссылки идут по возрастанию, кнопки — низкая нота. */
function noteFor(el: Element): number {
  const note = el.getAttribute("data-note");
  if (note !== null) return Number(note);
  if (el.matches("a[href]")) {
    const links = Array.from(document.querySelectorAll("main a[href]"));
    return Math.max(0, links.indexOf(el));
  }
  return -1;
}

const typing = (t: EventTarget | null) =>
  t instanceof HTMLTextAreaElement ||
  (t instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "file"].includes(t.type)) ||
  (t instanceof HTMLElement && t.isContentEditable);

// Слушает нажатия на всём сайте и играет звук по настройке «Звук». Ничего не рисует.
export function SoundLayer() {
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const mode = getSetting("sound");
      if (mode === "off" || !(event.target instanceof Element)) return;
      const el = event.target.closest(PRESSABLE);
      // Нажатие в поле ввода — не кнопка: в режиме «Клавиши» щёлкают сами буквы
      if (!el || (el.matches("label") && typing(event.target))) return;
      playTap(mode, noteFor(el));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const mode = getSetting("sound");
      if (mode === "off" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key;
      const t = event.target;

      // Кнопка или ссылка, нажатая с клавиатуры (Enter или пробел)
      if ((key === "Enter" || key === " ") && t instanceof Element && !typing(t)) {
        const el = t.closest(PRESSABLE);
        if (el) {
          playTap(mode, noteFor(el), true);
          return;
        }
      }
      // «Клавиши»: щёлкает каждая буква — в полях, в Вордле и в тесте
      if (mode === "keys" && (key.length === 1 || key === "Backspace" || key === "Enter")) {
        playTap(mode, -1, key === " " || key === "Enter");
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
