// Запросы к Gemini. Только для сервера: ключ GEMINI_API_KEY не должен
// попадать в браузер.
import type { WordInfo } from "./word-types";

// Flash-Lite: быстрая и бесплатная. Другую модель можно задать в .env.local
// через GEMINI_MODEL.
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
const TIMEOUT_MS = 45_000;

/** Ошибка с текстом, который можно показать пользователю. */
export class GeminiError extends Error {}

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Отправляет запрос и возвращает ответ в виде объекта нужной формы. */
async function ask<T>(parts: Part[], responseSchema: object): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiError("На сервере нет ключа Gemini (GEMINI_API_KEY в .env.local).");
  }

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.2, // меньше «фантазии», больше точности
          },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new GeminiError("Gemini долго не отвечает. Попробуй ещё раз через минуту.");
    }
    throw new GeminiError("Не получилось связаться с Gemini. Проверь интернет.");
  }

  if (!res.ok) {
    console.error("Gemini error", res.status, (await res.text()).slice(0, 500));
    throw new GeminiError(
      res.status === 429
        ? "Слишком много запросов к Gemini. Подожди минуту и попробуй снова."
        : `Gemini вернул ошибку ${res.status}. Попробуй ещё раз чуть позже.`,
    );
  }

  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new GeminiError("Gemini прислал пустой ответ. Попробуй ещё раз.");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new GeminiError("Gemini прислал непонятный ответ. Попробуй ещё раз.");
  }
}

const clean = (value: unknown) => String(value ?? "").trim();
const cleanList = (value: unknown) =>
  (Array.isArray(value) ? value : [])
    .map((v) => clean(v).toLowerCase())
    .filter(Boolean)
    .slice(0, 3);

const wordSchema = {
  type: "OBJECT",
  properties: {
    isKazakhWord: { type: "BOOLEAN" },
    lemma: { type: "STRING" },
    root: { type: "STRING" },
    translations: { type: "ARRAY", items: { type: "STRING" } },
    rootTranslations: { type: "ARRAY", items: { type: "STRING" } },
    example: { type: "STRING" },
    exampleTranslation: { type: "STRING" },
  },
  required: [
    "isKazakhWord",
    "lemma",
    "root",
    "translations",
    "rootTranslations",
    "example",
    "exampleTranslation",
  ],
};

/** Начальная форма, корень, переводы и пример для слова из текста. */
export async function lookupWord(word: string, sentence: string): Promise<WordInfo> {
  const prompt = `You are a careful Kazakh–Russian lexicographer. A Russian-speaking learner with basic Kazakh clicked one word in a Kazakh text (Cyrillic script).

Word as written in the text: "${word}"
Sentence it came from: "${sentence}"

Return JSON:
- isKazakhWord: false if the token is a number, a proper name, or a non-Kazakh word; otherwise true.
- lemma: the dictionary form in lowercase Kazakh Cyrillic. Nouns: nominative singular without plural, possessive or case endings. Verbs: the infinitive in -у. Adjectives: the base form.
- root: the root morpheme (түбір) the lemma is built from, in dictionary form, without derivational suffixes (for "оқушы" the root is "оқу", for "жазушылық" it is "жазу"). If the lemma is already a root, repeat the lemma.
- translations: 1 to 3 Russian translations of the lemma, lowercase, single words or very short phrases. Put first the meaning used in this sentence.
- rootTranslations: 1 to 3 Russian translations of the root, lowercase.
- example: one NEW simple Kazakh sentence of 5–9 words (A2 level) that uses the lemma in the same meaning. It must differ from the sentence above.
- exampleTranslation: the Russian translation of that example.

Do not invent meanings. If you are unsure about the root, repeat the lemma.`;

  const raw = await ask<Record<string, unknown>>([{ text: prompt }], wordSchema);
  const lemma = clean(raw.lemma).toLowerCase() || word.toLowerCase();
  return {
    isKazakhWord: raw.isKazakhWord !== false,
    lemma,
    root: clean(raw.root).toLowerCase() || lemma,
    translations: cleanList(raw.translations),
    rootTranslations: cleanList(raw.rootTranslations),
    example: clean(raw.example),
    exampleTranslation: clean(raw.exampleTranslation),
  };
}

const ocrSchema = {
  type: "OBJECT",
  properties: { text: { type: "STRING" } },
  required: ["text"],
};

/** Читает казахский текст с фотографии. data — картинка в base64. */
export async function readTextFromImage(mimeType: string, data: string): Promise<string> {
  const prompt = `Transcribe the Kazakh text from this photo (Cyrillic script).
- Copy the text exactly as printed, including the letters ә ғ қ ң ө ұ ү һ і. Do not translate, correct or summarise.
- Keep paragraphs: put one empty line between them. Join lines that were broken only by the page width.
- Skip page numbers, headers, footers and anything that is not part of the main text.
- If there is no readable text, return an empty string.`;

  const raw = await ask<{ text?: unknown }>(
    [{ inlineData: { mimeType, data } }, { text: prompt }],
    ocrSchema,
  );
  return clean(raw.text);
}
