"use server";

import { allow } from "@/lib/limits";
import { requireUser } from "@/lib/session";
import { WordError, createOwnWord, deleteWord, updateWord } from "@/lib/words";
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

// Буквы любого алфавита, внутри можно пробел, дефис и апостроф
const WORD = /^\p{L}+(?:[ '’-]\p{L}+)*$/u;
const kazakhWord = (value: unknown) => text(value, 60).replace(/\s+/g, " ").toLowerCase();

/** Добавляет своё слово, без текста. Видит его только сам человек. */
export async function addOwnWordAction(input: {
  lemma: string;
  translations: string;
  root: string;
  rootTranslations: string;
  example: string;
  exampleTranslation: string;
}): Promise<Result<{ word: SavedWord }>> {
  const user = await requireUser();
  const lemma = kazakhWord(input.lemma);
  const root = kazakhWord(input.root) || lemma;
  const translations = split(input.translations);
  if (!lemma) return { ok: false, message: "Впиши слово." };
  if (!WORD.test(lemma)) return { ok: false, message: "В слове могут быть только буквы, пробел и дефис." };
  if (!WORD.test(root)) return { ok: false, message: "В корне могут быть только буквы, пробел и дефис." };
  if (translations.length === 0) return { ok: false, message: "Нужен хотя бы один перевод." };
  try {
    if (!(await allow(`own:${user.id}`, 30, 60))) {
      return { ok: false, message: "Слишком быстро. Подожди минуту." };
    }
    const word = await createOwnWord(user.id, {
      word: lemma,
      lemma,
      root,
      translations,
      rootTranslations: split(input.rootTranslations),
      example: text(input.example, 300),
      exampleTranslation: text(input.exampleTranslation, 300),
      context: "",
    });
    return { ok: true, word };
  } catch (err) {
    if (err instanceof WordError) return { ok: false, message: err.message };
    console.error("addOwnWord failed", err);
    return { ok: false, message: "Не получилось сохранить слово." };
  }
}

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
