// Типы слова. Без серверного кода — файл можно подключать и в браузере.

/** Что известно о слове: из Викисловаря или от Gemini. Пустые поля — данных нет. */
export type WordInfo = {
  lemma: string; // начальная форма: «кітап»
  root: string; // корень (түбір): «оқу» для «оқушы»
  translations: string[]; // переводы начальной формы
  rootTranslations: string[]; // переводы корня
  example: string; // новый пример на казахском
  exampleTranslation: string; // перевод примера
  isKazakhWord: boolean; // false — число, имя, русское слово
};

/** Ответ поиска: один или несколько вариантов («жазды» — и «жазу», и «жаз»). */
export type Lookup = {
  source: "wiktionary" | "gemini";
  options: WordInfo[]; // пусто — в словаре не нашлось
  english?: string; // подсказка, если есть только английский перевод
};

/** Слово, сохранённое в базе. */
export type SavedWord = Omit<WordInfo, "isKazakhWord"> & {
  id: string;
  word: string; // как написано в тексте: «кітаптарымды»
  context: string; // предложение из текста
  stage: number; // сложность теста: 1, 2 или 3
};

export type NewWord = Omit<SavedWord, "id" | "stage"> & { textId: string };

/** Вместо id текста — у слов, которые человек добавил сам. В базе у них text_id пустой. */
export const OWN_WORDS = "own";
export const OWN_WORDS_TITLE = "Мои добавленные";
