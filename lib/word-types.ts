// Типы слова. Без серверного кода — файл можно подключать и в браузере.

/** То, что Gemini рассказывает о слове. */
export type WordInfo = {
  lemma: string; // начальная форма: «кітап»
  root: string; // корень (түбір): «оқу» для «оқушы»
  translations: string[]; // переводы начальной формы
  rootTranslations: string[]; // переводы корня
  example: string; // новый пример на казахском
  exampleTranslation: string; // перевод примера
  isKazakhWord: boolean; // false — число, имя, русское слово
};

/** Слово, сохранённое в базе. */
export type SavedWord = Omit<WordInfo, "isKazakhWord"> & {
  id: string;
  word: string; // как написано в тексте: «кітаптарымды»
  context: string; // предложение из текста
  stage: number; // сложность теста: 1, 2 или 3
};

export type NewWord = Omit<SavedWord, "id" | "stage"> & { textId: string };
