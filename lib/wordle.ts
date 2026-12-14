// Правила вордла. Без серверного кода — работает в браузере.
import { normalizeKazakh, type QuizEntry } from "./quiz";

export const ATTEMPTS = 6;

/** Казахская раскладка. */
export const KEY_ROWS = ["әіңғүұқөһ", "йцукенгшщзхъ", "фывапролджэ", "ячсмитьбю"].map((row) => [...row]);
const LETTERS = new Set(KEY_ROWS.flat());

export const isLetter = (ch: string) => LETTERS.has(ch);

/** right — на своём месте, near — есть в слове, но не здесь, none — нет в слове. */
export type Mark = "right" | "near" | "none";

/** Слова, которые можно загадать: одно слово от 3 до 10 букв. */
export function playable(entries: QuizEntry[]): QuizEntry[] {
  return entries
    .map((e) => ({ ...e, key: normalizeKazakh(e.key) }))
    .filter(({ key }) => key.length >= 3 && key.length <= 10 && [...key].every(isLetter));
}

/**
 * Подсветка попытки. Каждая буква слова засчитывается один раз: если в слове одна «а»,
 * а в попытке две, вторая будет серой.
 */
export function markGuess(guess: string, word: string): Mark[] {
  const marks: Mark[] = [...guess].map((ch, i) => (ch === word[i] ? "right" : "none"));
  const left = [...word].filter((_, i) => marks[i] !== "right");
  [...guess].forEach((ch, i) => {
    if (marks[i] === "right") return;
    const at = left.indexOf(ch);
    if (at < 0) return;
    marks[i] = "near";
    left.splice(at, 1);
  });
  return marks;
}

/** Лучшее, что известно о каждой букве, — для цвета клавиш. */
export function keyMarks(guesses: string[], word: string): Map<string, Mark> {
  const rank: Record<Mark, number> = { none: 0, near: 1, right: 2 };
  const known = new Map<string, Mark>();
  for (const guess of guesses) {
    markGuess(guess, word).forEach((mark, i) => {
      const old = known.get(guess[i]);
      if (!old || rank[mark] > rank[old]) known.set(guess[i], mark);
    });
  }
  return known;
}

/** Перемешанная очередь слов. Последнее сыгранное не ставим первым. */
export function shuffled(words: QuizEntry[], last?: string): QuizEntry[] {
  const queue = [...words];
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  if (queue.length > 1 && queue[0].key === last) queue.push(queue.shift()!);
  return queue;
}
