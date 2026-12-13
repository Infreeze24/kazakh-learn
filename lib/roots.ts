// Группировка слов по общему корню. Без серверного кода — работает и в браузере.
import type { SavedWord } from "./word-types";

export type RootEntry = { root: string; translations: string[]; words: SavedWord[] };

/** Собирает слова с одинаковым корнем вместе. */
export function byRoot(words: SavedWord[]): RootEntry[] {
  const map = new Map<string, RootEntry>();
  for (const w of words) {
    const key = w.root || w.lemma;
    let entry = map.get(key);
    if (!entry) {
      entry = { root: key, translations: [], words: [] };
      map.set(key, entry);
    }
    entry.words.push(w);
    // Перевод корня; если его нет, а корень совпал со словом — перевод слова.
    const source = w.rootTranslations.length
      ? w.rootTranslations
      : key === w.lemma
        ? w.translations
        : [];
    for (const t of source) {
      if (!entry.translations.includes(t)) entry.translations.push(t);
    }
  }
  return [...map.values()];
}
