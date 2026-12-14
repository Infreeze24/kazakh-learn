// Составление вопросов теста. Без серверного кода — работает в браузере.
import { byRoot } from "./roots";
import type { SavedWord } from "./word-types";

export type QuizMode = "words" | "roots";
export type QuizLevel = 1 | 2 | 3; // 1 — лёгкий, 2 — нормальный, 3 — сложный (писать самому)

/** Одна единица для заучивания: слово или корень. */
export type QuizEntry = {
  key: string; // казахское слово или корень
  wordId: string | null; // для истории ответов; у корней пока не записываем
  translations: string[];
  example: string;
  exampleTranslation: string;
};

export type Question = {
  entry: QuizEntry;
  level: QuizLevel;
  prompt: string; // что спрашиваем
  options: { key: string; label: string }[]; // варианты; верный — с key === entry.key; на уровне 3 пусто
};

/** Сколько разных слов нужно в словаре: для выбора из вариантов — 4, для письма — 1. */
export const minEntries = (level: QuizLevel) => (level === 3 ? 1 : 4);
export const QUIZ_SIZE = 10;
const OPTIONS = 4;

/** Слова или корни из словаря без повторов. */
export function toEntries(words: SavedWord[], mode: QuizMode): QuizEntry[] {
  if (mode === "roots") {
    return byRoot(words)
      .filter((r) => r.translations.length > 0)
      .map((r) => ({
        key: r.root,
        wordId: null,
        translations: r.translations.slice(0, 3),
        example: "",
        exampleTranslation: "",
      }));
  }
  // Одно слово может быть сохранено из нескольких текстов — спрашиваем его один раз
  const map = new Map<string, QuizEntry>();
  for (const w of words) {
    if (map.has(w.lemma) || w.translations.length === 0) continue;
    map.set(w.lemma, {
      key: w.lemma,
      wordId: w.id,
      translations: w.translations,
      example: w.example,
      exampleTranslation: w.exampleTranslation,
    });
  }
  return [...map.values()];
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Есть ли общий перевод: такие слова нельзя ставить рядом — верными были бы оба. */
function sameMeaning(a: QuizEntry, b: QuizEntry): boolean {
  return a.translations.some((t) => b.translations.includes(t));
}

const ru = (e: QuizEntry) => e.translations.join(", ");

/** Один вопрос с неверными вариантами из всего словаря (all). */
export function buildQuestion(entry: QuizEntry, all: QuizEntry[], level: QuizLevel): Question {
  const wrong: QuizEntry[] = [];
  for (const other of level === 3 ? [] : shuffle(all)) {
    if (wrong.length === OPTIONS - 1) break;
    if (other.key === entry.key || sameMeaning(other, entry)) continue;
    wrong.push(other);
  }
  // Писать самому: так задумано или не из чего выбирать
  if (wrong.length === 0) return { entry, level: 3, prompt: ru(entry), options: [] };
  return {
    entry,
    level,
    prompt: level === 1 ? entry.key : ru(entry),
    options: shuffle([entry, ...wrong]).map((e) => ({
      key: e.key,
      label: level === 1 ? ru(e) : e.key,
    })),
  };
}

/** Вопросы по выбранным словам (ask), не больше QUIZ_SIZE. */
export function buildQuiz(ask: QuizEntry[], all: QuizEntry[], level: QuizLevel): Question[] {
  return shuffle(ask)
    .slice(0, QUIZ_SIZE)
    .map((entry) => buildQuestion(entry, all, level));
}

// Похожие на вид латинские буквы: их легко набрать случайно, за ошибку не считаем
const LOOKALIKE: Record<string, string> = {
  a: "а", c: "с", e: "е", h: "һ", i: "і", k: "к", m: "м", o: "о",
  p: "р", t: "т", x: "х", y: "у", "ə": "ә", "ɵ": "ө",
};

/** Приводит ввод к виду, в котором его можно сравнивать: регистр, пробелы, латиница. */
export function normalizeKazakh(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[a-zəɵ]/g, (ch) => LOOKALIKE[ch] ?? ch)
    .replace(/[‐‑–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

// Казахская буква → русская, которой её часто заменяют
const PLAIN: Record<string, string> = {
  ә: "а", ғ: "г", қ: "к", ң: "н", ө: "о", ұ: "у", ү: "у", һ: "х", і: "и",
};
const plain = (text: string) =>
  normalizeKazakh(text).replace(/[әғқңөұүһі]/g, (ch) => PLAIN[ch]);

export type TypedResult =
  | "right"
  | "letters" // слово то, но казахские буквы перепутаны: «оку» вместо «оқу»
  | "synonym" // другое слово из словаря с таким же переводом
  | "wrong";

export function checkTyped(typed: string, entry: QuizEntry, all: QuizEntry[]): TypedResult {
  const value = normalizeKazakh(typed);
  if (value === normalizeKazakh(entry.key)) return "right";
  const other = all.find((e) => e.key !== entry.key && normalizeKazakh(e.key) === value);
  if (other && sameMeaning(other, entry)) return "synonym";
  return plain(value) === plain(entry.key) ? "letters" : "wrong";
}
