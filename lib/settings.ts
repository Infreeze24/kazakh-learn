// Настройки оформления. Хранятся в атрибутах тега <html> (data-theme и т. д.)
// и в localStorage — памяти браузера на этом устройстве.
// Файл используется только в клиентских компонентах ("use client").
import { useSyncExternalStore } from "react";

import { DEFAULTS, type SettingKey } from "./settings-options";

const EVENT = "kl-settings";

export function getSetting(key: SettingKey): string {
  return document.documentElement.dataset[key] ?? DEFAULTS[key];
}

export function setSetting(key: SettingKey, value: string): void {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(`kl-${key}`, value);
  } catch {
    // Приватный режим: настройка подействует до закрытия вкладки
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

/** Текущее значение настройки; компонент обновится, когда она изменится. */
export function useSetting(key: SettingKey): string {
  return useSyncExternalStore(
    subscribe,
    () => getSetting(key),
    () => DEFAULTS[key],
  );
}
