"use client";

import { useRef, useState, useTransition } from "react";
import { KazakhKeys } from "@/components/kazakh-keys";
import type { SavedWord } from "@/lib/word-types";
import { addOwnWordAction } from "./actions";

/** Своё слово без текста. Пока форма закрыта, видна только кнопка. */
export function AddWordForm({ onAdd }: { onAdd: (word: SavedWord) => void }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const first = useRef<HTMLInputElement>(null);
  // Казахское поле, где был курсор: туда вставляют букву кнопки
  const target = useRef<HTMLInputElement>(null);

  if (!open) {
    return (
      <button type="button" className="btn self-start" onClick={() => setOpen(true)}>
        Добавить своё слово
      </button>
    );
  }

  // Не form action: React стёр бы поля и после ошибки
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "");
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await addOwnWordAction({
          lemma: value("lemma"),
          translations: value("translations"),
          root: value("root"),
          rootTranslations: value("rootTranslations"),
          example: value("example"),
          exampleTranslation: value("exampleTranslation"),
        });
        if (!result.ok) {
          setMessage({ ok: false, text: result.message });
          return;
        }
        onAdd(result.word);
        form.reset();
        target.current = first.current;
        first.current?.focus();
        setMessage({ ok: true, text: `Слово «${result.word.lemma}» добавлено. Можно вписать следующее.` });
      } catch {
        setMessage({ ok: false, text: "Нет связи с сайтом. Слово не сохранено, попробуй ещё раз." });
      }
    });
  }

  const kazakh = {
    className: "field",
    lang: "kk",
    autoComplete: "off",
    autoCorrect: "off",
    autoCapitalize: "none",
    spellCheck: false,
    onFocus: (event: React.FocusEvent<HTMLInputElement>) => {
      target.current = event.currentTarget;
    },
  } as const;
  const label = "flex flex-col gap-1 text-sm text-muted";

  return (
    <form onSubmit={submit} className="card flex flex-col gap-3 p-5">
      <h2 className="font-hand text-3xl leading-none text-accent">своё слово</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Слово на казахском
          <input {...kazakh} ref={first} name="lemma" required maxLength={60} autoFocus />
        </label>
        <label className={label}>
          Перевод (через запятую)
          <input name="translations" className="field" required maxLength={200} autoComplete="off" />
        </label>
      </div>
      <KazakhKeys field={() => target.current ?? first.current} />

      <details>
        <summary className="cursor-pointer text-sm font-semibold text-accent">
          Корень и пример (по желанию)
        </summary>
        <div className="grid gap-3 pt-3 sm:grid-cols-2">
          <label className={label}>
            Корень
            <input {...kazakh} name="root" maxLength={60} />
          </label>
          <label className={label}>
            Перевод корня
            <input name="rootTranslations" className="field" maxLength={200} autoComplete="off" />
          </label>
          <label className={label}>
            Пример на казахском
            <input {...kazakh} name="example" maxLength={300} />
          </label>
          <label className={label}>
            Перевод примера
            <input name="exampleTranslation" className="field" maxLength={300} autoComplete="off" />
          </label>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Сохраняю…" : "Сохранить слово"}
        </button>
        <button
          type="button"
          className="choice"
          onClick={() => {
            setOpen(false);
            setMessage(null);
          }}
        >
          Закрыть
        </button>
      </div>
      <p aria-live="polite" className={`min-h-5 text-sm ${message?.ok ? "text-muted" : "text-danger"}`}>
        {message?.text}
      </p>
    </form>
  );
}
