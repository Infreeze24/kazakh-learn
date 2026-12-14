"use client";

import { Suspense, use, useActionState, useRef, useState } from "react";
import Link from "next/link";
import { addText, type AddTextState } from "./actions";

const initialState: AddTextState = { message: "", title: "", content: "" };
const MAX_SIDE = 1800; // фото уменьшаем до этого размера по длинной стороне

/** Уменьшает фото в браузере: так оно быстрее отправляется и влезает в лимит. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no blob"))), "image/jpeg", 0.85),
  );
}

/** Текст с фото читает Gemini, поэтому без ключа вместо кнопки — ссылка на «Аккаунт». */
function PhotoButton({
  hasGemini,
  reading,
  disabled,
  onClick,
}: {
  hasGemini: Promise<boolean>;
  reading: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  if (!use(hasGemini)) {
    return (
      <p className="text-sm text-muted">
        Чтобы добавлять текст с фото,{" "}
        <Link href="/account" className="marker font-semibold text-ink">
          подключи свой Gemini
        </Link>
      </p>
    );
  }
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="choice">
      {reading ? "Читаю фото…" : "Текст с фото"}
    </button>
  );
}

export function AddTextForm({
  maxLength,
  hasGemini,
}: {
  maxLength: number;
  hasGemini: Promise<boolean>;
}) {
  const [state, formAction, pending] = useActionState(addText, initialState);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");

  async function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // чтобы то же фото можно было выбрать снова
    if (!file) return;

    setReading(true);
    setPhotoMessage("");
    try {
      let image: Blob;
      try {
        image = await shrink(file);
      } catch {
        throw new Error("Браузер не смог открыть это фото. Попробуй JPEG или PNG.");
      }
      const body = new FormData();
      body.append("image", image, "photo.jpg");
      const res = await fetch("/api/ocr", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.text) {
        throw new Error(data.error || "Не получилось прочитать фото.");
      }
      // Дописываем к тому, что уже есть в поле: так можно снять несколько страниц
      const field = textarea.current;
      if (field) {
        field.value = [field.value.trim(), data.text].filter(Boolean).join("\n\n").slice(0, maxLength);
        field.focus();
      }
      setPhotoMessage("Текст с фото добавлен. Проверь его и поправь ошибки перед сохранением.");
    } catch (err) {
      setPhotoMessage(err instanceof Error ? err.message : "Не получилось прочитать фото.");
    } finally {
      setReading(false);
    }
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="title" className="text-sm font-medium text-ink">
        Название (необязательно)
      </label>
      <input
        id="title"
        name="title"
        defaultValue={state.title}
        placeholder="Например: Абай Құнанбаев"
        className="field"
      />

      <label htmlFor="content" className="text-sm font-medium text-ink">
        Текст на казахском
      </label>
      <textarea
        ref={textarea}
        id="content"
        name="content"
        required
        rows={8}
        maxLength={maxLength}
        defaultValue={state.content}
        lang="kk"
        placeholder="Вставь сюда текст (Ctrl+V)"
        className="field"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending || reading} className="btn">
          {pending ? "Сохраняю…" : "Сохранить текст"}
        </button>
        <Suspense fallback={null}>
          <PhotoButton
            hasGemini={hasGemini}
            reading={reading}
            disabled={pending || reading}
            onClick={() => fileInput.current?.click()}
          />
        </Suspense>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          onChange={onPhoto}
          className="hidden"
        />
      </div>

      <p aria-live="polite" className="min-h-5 text-sm text-muted">
        {photoMessage}
      </p>
      <p aria-live="polite" className="min-h-5 text-sm text-danger">
        {state.message}
      </p>
    </form>
  );
}
