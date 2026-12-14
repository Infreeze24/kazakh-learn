"use client";

import { useEffect, useState } from "react";
import type { QuizEntry } from "@/lib/quiz";
import { drawResult } from "@/lib/wordle-photo";

type Photo = { url: string; file: File };

/** Картинка после победы. null — ещё рисуется или не получилась. */
export function useResultPhoto(won: boolean, guesses: string[], entry: QuizEntry): Photo | null {
  const [photo, setPhoto] = useState<Photo | null>(null);
  useEffect(() => {
    if (!won) return;
    let url = "";
    let gone = false;
    // Сначала даём клеткам открыться по очереди
    const timer = setTimeout(async () => {
      try {
        const blob = await drawResult(guesses, entry);
        if (!blob || gone) return;
        url = URL.createObjectURL(blob);
        setPhoto({ url, file: new File([blob], `wordle-${entry.key}.png`, { type: "image/png" }) });
      } catch (err) {
        console.error("photo failed", err); // останется обычная таблица
      }
    }, 900 + entry.key.length * 120);
    return () => {
      gone = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [won, guesses, entry]);
  return photo;
}

export function PhotoButtons({ photo }: { photo: Photo }) {
  // Отправить файл умеют телефоны и часть браузеров на компьютере
  const canShare = navigator.canShare?.({ files: [photo.file] }) ?? false;
  return (
    <>
      <a href={photo.url} download={photo.file.name} className="choice">
        Сохранить фото
      </a>
      {canShare && (
        <button
          type="button"
          className="choice"
          onClick={() => {
            navigator.share({ files: [photo.file] }).catch(() => {}); // передумал отправлять
          }}
        >
          Поделиться
        </button>
      )}
    </>
  );
}
