"use client";

import { useEffect, useRef, useState } from "react";
import { logOutHere } from "./log-out";
import {
  BG_EVENT,
  MAX_BG_SIZE,
  clearCustomBg,
  loadCustomBg,
  saveCustomBg,
} from "@/lib/bg-store";
import { setSetting, useSetting } from "@/lib/settings";
import type { SettingKey } from "@/lib/settings-options";
import { playTap } from "@/lib/sound";

const THEMES = [
  { id: "light", name: "Аспан", hint: "небо, светлая", colors: ["#fdfdfa", "#1c6f8c", "#ffe066"] },
  { id: "dark", name: "Түн", hint: "ночь, тёмная", colors: ["#17212b", "#58c4e4", "#f2c14e"] },
  { id: "steppe", name: "Дала", hint: "степь, тёплая", colors: ["#fbf5e6", "#9c5216", "#f6c66a"] },
  { id: "real", name: "Шын", hint: "настоящая старая тетрадь", colors: ["#f3ecda", "#24408e", "#b98a58"] },
];

const TONES = [
  { id: "calm", name: "Спокойные" },
  { id: "normal", name: "Обычные" },
  { id: "vivid", name: "Яркие" },
];

const BACKGROUNDS = [
  { id: "plain", name: "Чистый", hint: "без рисунка" },
  { id: "grid", name: "Клетка", hint: "как в тетради" },
  { id: "blobs", name: "Пятна", hint: "плавают" },
  { id: "aurora", name: "Аврора", hint: "переливается" },
  { id: "ulpa", name: "Ұлпа", hint: "новогодний лес" },
  { id: "desk", name: "Стол", hint: "деревянный" },
];

const WINTER = [
  { id: "auto", name: "Авто" },
  { id: "on", name: "Всегда" },
  { id: "off", name: "Нет" },
];

const SOUNDS = [
  { id: "off", name: "Нет" },
  { id: "flute", name: "Флейта" },
  { id: "xylophone", name: "Ксилофон" },
  { id: "pebble", name: "Камешек" },
  { id: "pen", name: "Ручка" },
  { id: "keys", name: "Клавиши" },
];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-hand text-2xl leading-none text-accent">{title}</h3>
      {children}
    </section>
  );
}

// Ряд из нескольких кнопок, где выбрана одна
function Segmented({
  setting,
  options,
  onPick,
}: {
  setting: SettingKey;
  options: { id: string; name: string }[];
  onPick?: (id: string) => void;
}) {
  const value = useSetting(setting);
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => {
            setSetting(setting, o.id);
            onPick?.(o.id);
          }}
          className="choice justify-center"
        >
          {o.name}
        </button>
      ))}
    </div>
  );
}

/** Ползунок громкости. Отпустил — звучит пример с новой громкостью. */
function VolumeSlider() {
  const volume = useSetting("volume");
  const sound = useSetting("sound");
  const preview = () => playTap(sound, 2);
  return (
    <div className="-mt-2 flex items-center gap-3 text-sm">
      <span id="volume-label">Громкость</span>
      <input
        type="range"
        min={0}
        max={100}
        step={10}
        value={volume}
        disabled={sound === "off"}
        aria-labelledby="volume-label"
        aria-valuetext={`${volume}%`}
        onChange={(e) => setSetting("volume", e.target.value)}
        onPointerUp={preview}
        onKeyUp={(e) => e.key.startsWith("Arrow") && preview()}
        className="flex-1 accent-(--accent) disabled:opacity-40"
      />
      <span className="w-10 text-right text-muted tabular-nums">{volume}%</span>
    </div>
  );
}

export function SettingsDrawer({
  open,
  onClose,
  showLogout,
}: {
  open: boolean;
  onClose: () => void;
  showLogout: boolean;
}) {
  const theme = useSetting("theme");
  const bg = useSetting("bg");
  const motion = useSetting("motion");
  const panel = useRef<HTMLElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [bgName, setBgName] = useState<string | null>(null);
  const [bgError, setBgError] = useState("");

  // Имя своего файла, если он уже сохранён в браузере
  useEffect(() => {
    const refresh = () =>
      loadCustomBg()
        .then((stored) => setBgName(stored?.name ?? null))
        .catch(() => setBgName(null));
    void refresh();
    window.addEventListener(BG_EVENT, refresh);
    return () => window.removeEventListener(BG_EVENT, refresh);
  }, []);

  // Esc закрывает панель; при открытии переносим в неё фокус клавиатуры
  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Настоящая тетрадь лежит на столе: вместе с темой меняем простой фон на «Стол».
  // Свой или рисованный фон не трогаем.
  function pickTheme(id: string) {
    setSetting("theme", id);
    if (id === "real" && (bg === "plain" || bg === "grid")) setSetting("bg", "desk");
    if (id !== "real" && theme === "real" && bg === "desk") setSetting("bg", "grid");
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // чтобы тот же файл можно было выбрать снова
    if (!file) return;
    if (!/^(image|video)\//.test(file.type)) {
      setBgError("Нужен файл с фото, GIF или видео.");
      return;
    }
    if (file.size > MAX_BG_SIZE) {
      setBgError("Файл больше 30 МБ. Выбери поменьше.");
      return;
    }
    try {
      await saveCustomBg(file);
      setSetting("bg", "custom");
      setBgError("");
    } catch {
      setBgError("Не получилось сохранить файл в браузере.");
    }
  }

  async function removeCustom() {
    await clearCustomBg().catch(() => {});
    if (bg === "custom") setSetting("bg", "grid");
    setBgError("");
  }

  return (
    <>
      <div className="drawer-backdrop" data-open={open} onClick={onClose} aria-hidden="true" />
      <aside
        ref={panel}
        className="drawer"
        data-open={open}
        inert={!open}
        tabIndex={-1}
        role="dialog"
        aria-label="Оформление"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-ink">
            <span className="hl">Оформление</span>
          </h2>
          <button type="button" onClick={onClose} className="choice" aria-label="Закрыть">
            ✕
          </button>
        </div>

        <Group title="тема">
          <div className="flex flex-col gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={theme === t.id}
                onClick={() => pickTheme(t.id)}
                className="choice"
              >
                <span className="flex overflow-hidden rounded border-2 border-ink" aria-hidden="true">
                  {t.colors.map((c) => (
                    <span key={c} className="h-6 w-4" style={{ background: c }} />
                  ))}
                </span>
                <span className="flex flex-col">
                  <span className="font-semibold">{t.name}</span>
                  <span className="text-xs text-muted">{t.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </Group>

        <Group title="цвета">
          <Segmented setting="tone" options={TONES} />
        </Group>

        <Group title="фон">
          <div className="grid grid-cols-2 gap-2">
            {BACKGROUNDS.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={bg === b.id}
                onClick={() => setSetting("bg", b.id)}
                className="choice flex-col !items-start !gap-0"
              >
                <span className="font-semibold">{b.name}</span>
                <span className="text-xs text-muted">{b.hint}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={bg === "custom"}
            onClick={() => (bgName ? setSetting("bg", "custom") : fileInput.current?.click())}
            className="choice flex-col !items-start !gap-0"
          >
            <span className="font-semibold">Своё фото, GIF или видео</span>
            <span className="max-w-full truncate text-xs text-muted">
              {bgName ?? "выбрать файл с этого устройства"}
            </span>
          </button>
          {bgName && (
            <div className="flex gap-4 text-sm">
              <button type="button" onClick={() => fileInput.current?.click()} className="text-accent underline">
                Заменить файл
              </button>
              <button type="button" onClick={removeCustom} className="text-danger underline">
                Убрать
              </button>
            </div>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*,video/mp4,video/webm"
            onChange={onFile}
            className="hidden"
          />
          <p aria-live="polite" className="text-sm text-danger">
            {bgError}
          </p>
          <p className="text-xs text-muted">
            Файл хранится только в этом браузере и никуда не отправляется. До 30 МБ.
          </p>
        </Group>

        <Group title="зима">
          <Segmented setting="winter" options={WINTER} />
          <p className="text-xs text-muted">
            Снег и шапка поверх любого фона. Авто: с декабря по февраль, весной уйдут сами.
          </p>
        </Group>

        <Group title="звук">
          <Segmented
            setting="sound"
            options={SOUNDS}
            onPick={(id) => {
              // Сразу даём послушать, что выбрано
              const short = id === "keys" || id === "pen";
              (short ? [-1, 1, 3] : [0, 2, 4]).forEach((n, i) => setTimeout(() => playTap(id, n), i * (short ? 110 : 170)));
            }}
          />
          <p className="text-xs text-muted">
            Флейта и ксилофон: каждая вкладка и ссылка — своя нота по возрастанию. Камешек и ручка звенят тем выше, чем дальше ссылка. Клавиши щёлкают
            и при наборе текста.
          </p>
        </Group>

        <VolumeSlider />

        <label className="flex cursor-pointer items-center justify-between gap-3 border-t-2 border-dashed border-line pt-4 text-sm">
          Анимации
          <input
            type="checkbox"
            checked={motion !== "off"}
            onChange={(e) => setSetting("motion", e.target.checked ? "on" : "off")}
            className="h-5 w-5 accent-(--accent)"
          />
        </label>

        {showLogout && (
          <button
            type="button"
            onClick={logOutHere}
            className="mt-auto self-start text-sm text-muted underline hover:text-ink"
          >
            Выйти из аккаунта
          </button>
        )}
      </aside>
    </>
  );
}
