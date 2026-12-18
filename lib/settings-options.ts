// Список настроек оформления и стартовый скрипт. Без кода React,
// поэтому файл можно подключать и на сервере (layout.tsx), и в браузере.

export const OPTIONS = {
  theme: ["light", "dark", "steppe", "real"],
  tone: ["calm", "normal", "vivid"],
  bg: ["plain", "grid", "blobs", "aurora", "ulpa", "desk", "custom"],
  sound: ["off", "flute", "xylophone", "pebble", "pen", "keys"],
  motion: ["on", "off"],
  winter: ["auto", "on", "off"],
  volume: ["0", "10", "20", "30", "40", "50", "60", "70", "80", "90", "100"], // громкость звуков, % // снег и шапка: по календарю / всегда / нет
} as const;

export type SettingKey = keyof typeof OPTIONS;

export const DEFAULTS: Record<SettingKey, string> = {
  theme: "light",
  tone: "normal",
  bg: "grid",
  sound: "flute",
  motion: "on",
  winter: "auto",
  volume: "100",
};

// Скрипт для layout.tsx: выполняется до показа страницы и ставит сохранённые
// настройки, чтобы экран не мигал. data-season="winter" — с декабря по февраль
// по часам устройства: в марте снег и шапка исчезнут сами.
// Нет сохранённой темы — берём тему системы.
export const SETTINGS_INIT_SCRIPT = `(function(){try{var d=document.documentElement,o=${JSON.stringify(
  OPTIONS,
)},f=${JSON.stringify(
  DEFAULTS,
)};for(var k in o){var v=localStorage.getItem("kl-"+k);if(o[k].indexOf(v)<0){v=k==="theme"&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":f[k]}d.dataset[k]=v}var m=new Date().getMonth();d.dataset.season=m===11||m<2?"winter":""}catch(e){}})()`;
