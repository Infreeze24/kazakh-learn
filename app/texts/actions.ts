"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import {
  MAX_CONTENT_LENGTH,
  MAX_TITLE_LENGTH,
  createText,
  deleteText,
} from "@/lib/texts";

export type AddTextState = { message: string; title: string; content: string };

export async function addText(
  _prev: AddTextState,
  formData: FormData,
): Promise<AddTextState> {
  await requireSession();

  const content = String(formData.get("content") ?? "").trim();
  const typedTitle = String(formData.get("title") ?? "").trim();
  let title = typedTitle;
  // При ошибке возвращаем введённое, чтобы текст не пропал из формы
  const back = (message: string) => ({ message, title: typedTitle, content });

  if (!content) return back("Вставь текст.");
  if (content.length > MAX_CONTENT_LENGTH) {
    return back(
      `Текст слишком длинный: ${content.length} знаков, можно до ${MAX_CONTENT_LENGTH}. Раздели его на части.`,
    );
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return back(`Название слишком длинное (до ${MAX_TITLE_LENGTH} знаков).`);
  }
  // Нет названия — берём первые слова текста
  if (!title) {
    const firstWords = content.split(/\s+/).slice(0, 5).join(" ");
    title = firstWords.slice(0, 60);
  }

  let id: string;
  try {
    id = await createText(title, content);
  } catch {
    return back("Не получилось сохранить: база данных не отвечает.");
  }
  redirect(`/texts/${id}`);
}

export async function removeText(formData: FormData) {
  await requireSession();
  await deleteText(String(formData.get("id") ?? ""));
  redirect("/texts");
}
