"use server";

import { requireUser } from "@/lib/session";
import { WordError, deleteWord, updateWord } from "@/lib/words";
import type { SavedWord } from "@/lib/word-types";

type Result<T> = ({ ok: true } & T) | { ok: false; message: string };

const text = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);
// «книга, учебник» → ["книга", "учебник"]
const split = (value: unknown) =>
  String(value ?? "")
    .split(",")
    .map((v) => text(v, 60).toLowerCase())
    .filter(Boolean)
    .slice(0, 5);

/** Правит перевод и корень слова. Списки приходят строкой через запятую. */
export async function editWordAction(
  id: string,
  input: { translations: string; root: string; rootTranslations: string },
): Promise<Result<{ word: SavedWord }>> {
  const user = await requireUser();
  const translations = split(input.translations);
  if (translations.length === 0) {
    return { ok: false, message: "Нужен хотя бы один перевод." };
  }
  const root = text(input.root, 60).toLowerCase();
  if (!root) return { ok: false, message: "Впиши корень." };
  try {
    const word = await updateWord(user.id, text(id, 40), {
      translations,
      root,
      rootTranslations: split(input.rootTranslations),
    });
    return { ok: true, word };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof WordError ? err.message : "Не получилось сохранить правку.",
    };
  }
}

export async function deleteWordAction(id: string): Promise<Result<object>> {
  const user = await requireUser();
  try {
    await deleteWord(user.id, text(id, 40));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof WordError ? err.message : "Не получилось удалить слово.",
    };
  }
}
