"use server";

import { redirect } from "next/navigation";
import { allow } from "@/lib/limits";
import { requireUser } from "@/lib/session";
import {
  MAX_CONTENT_LENGTH,
  MAX_TITLE_LENGTH,
  TextError,
  createText,
  deleteText,
} from "@/lib/texts";

export type AddTextState = { message: string; title: string; content: string };

export async function addText(
  _prev: AddTextState,
  formData: FormData,
): Promise<AddTextState> {
  const user = await requireUser();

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
    if (!(await allow(`text:${user.id}`, 40, 86_400))) {
      return back("Сегодня добавлено слишком много текстов. Продолжи завтра.");
    }
    id = await createText(user.id, title, content);
  } catch (err) {
    return back(
      err instanceof TextError ? err.message : "Не получилось сохранить: база данных не отвечает.",
    );
  }
  redirect(`/texts/${id}`);
}

export async function removeText(formData: FormData) {
  const user = await requireUser();
  await deleteText(user.id, String(formData.get("id") ?? ""));
  redirect("/texts");
}
