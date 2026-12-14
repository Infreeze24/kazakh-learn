"use server";

import { askGemini, findWord } from "@/lib/dictionary";
import { GeminiError } from "@/lib/gemini";
import { allow } from "@/lib/limits";
import { requireUser } from "@/lib/session";
import { WordError, createWord, deleteWord } from "@/lib/words";
import { WiktionaryError } from "@/lib/wiktionary";
import type { Lookup, NewWord, SavedWord } from "@/lib/word-types";

type Result<T> = ({ ok: true } & T) | { ok: false; message: string };

const text = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);
const textList = (value: unknown) =>
  (Array.isArray(value) ? value : [])
    .map((v) => text(v, 60).toLowerCase())
    .filter(Boolean)
    .slice(0, 5);

/** Ищет слово в общем словарике и Викисловаре. Gemini не тратится. */
export async function lookupWordAction(
  word: string,
  sentence: string,
): Promise<Result<{ lookup: Lookup }>> {
  const user = await requireUser();
  const w = text(word, 60);
  if (!w) return { ok: false, message: "Пустое слово." };
  // Викисловарь пускает весь сайт 200 раз в минуту: один человек не должен занять всё
  if (!(await allow(`lookup:${user.id}`, 40, 60))) {
    return { ok: false, message: "Слишком быстро. Подожди минуту." };
  }
  try {
    return { ok: true, lookup: await findWord(w, text(sentence, 600)) };
  } catch (err) {
    if (err instanceof WiktionaryError) return { ok: false, message: err.message };
    console.error("findWord failed", err);
    return { ok: false, message: "Викисловарь не отвечает. Попробуй ещё раз или спроси Gemini." };
  }
}

/** Спрашивает у Gemini начальную форму, корень, переводы и пример. */
export async function askGeminiAction(
  word: string,
  sentence: string,
): Promise<Result<{ lookup: Lookup }>> {
  const user = await requireUser();
  const w = text(word, 60);
  if (!w) return { ok: false, message: "Пустое слово." };
  try {
    return { ok: true, lookup: await askGemini(user.geminiKey, w, text(sentence, 600)) };
  } catch (err) {
    if (err instanceof GeminiError) return { ok: false, message: err.message };
    console.error("askGemini failed", err);
    return { ok: false, message: "Не получилось перевести слово." };
  }
}

/** Сохраняет слово в словарь (после того как пользователь проверил перевод). */
export async function saveWordAction(input: NewWord): Promise<Result<{ word: SavedWord }>> {
  const user = await requireUser();
  const lemma = text(input.lemma, 60).toLowerCase();
  const translations = textList(input.translations);
  if (!lemma) return { ok: false, message: "Впиши начальную форму слова." };
  if (translations.length === 0) {
    return { ok: false, message: "Нужен хотя бы один перевод." };
  }
  try {
    const word = await createWord(user.id, {
      textId: text(input.textId, 40),
      word: text(input.word, 60),
      lemma,
      root: text(input.root, 60).toLowerCase() || lemma,
      translations,
      rootTranslations: textList(input.rootTranslations),
      example: text(input.example, 300),
      exampleTranslation: text(input.exampleTranslation, 300),
      context: text(input.context, 600),
    });
    return { ok: true, word };
  } catch (err) {
    if (err instanceof WordError) return { ok: false, message: err.message };
    console.error("saveWord failed", err);
    return { ok: false, message: "Не получилось сохранить слово." };
  }
}

export async function removeWordAction(id: string): Promise<Result<object>> {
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
