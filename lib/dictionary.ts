// Поиск слова: общий словарик → Викисловарь. Gemini — только по кнопке.
// Только для сервера.
import { lookupWord } from "./gemini";
import { stems } from "./kazakh-stems";
import { getSupabase } from "./supabase";
import { searchWiktionary, type WikiOption } from "./wiktionary";
import type { Lookup, WordInfo } from "./word-types";

type Option = WordInfo & Partial<Pick<WikiOption, "kind" | "cut">>;
type Entry = { source: Lookup["source"]; options: Option[] };

async function readEntry(form: string): Promise<Entry | null> {
  const { data, error } =
    (await getSupabase()?.from("dictionary").select("source, options").eq("form", form).maybeSingle()) ?? {};
  // Словарик — только ускорение: если таблицы ещё нет, ищем как обычно
  if (error) console.error("dictionary read failed", error.code);
  return (data as Entry | null) ?? null;
}

async function writeEntry(form: string, entry: Entry): Promise<void> {
  const { error } =
    (await getSupabase()
      ?.from("dictionary")
      .upsert({ form, ...entry, updated_at: new Date().toISOString() })) ?? {};
  if (error) console.error("dictionary write failed", error.code);
}

/**
 * Есть ли такое слово в общем словарике — сама форма или её начальная форма без окончаний.
 * null — база не ответила, тогда лучше пропустить слово, чем мешать игре.
 */
export async function isKnownWord(word: string): Promise<boolean | null> {
  const forms = [...new Set([word, ...stems(word).map((s) => s.lemma)])];
  const { data, error } =
    (await getSupabase()?.from("dictionary").select("form").in("form", forms).limit(1)) ?? {};
  if (error || !data) return null;
  return data.length > 0;
}

/** Слово стоит в конце предложения — там в казахском обычно глагол. */
function endsSentence(word: string, sentence: string): boolean {
  const tail = sentence.toLowerCase().replace(/[^\p{L}]+$/u, "");
  return tail.endsWith(word);
}

/** «жазды»: в конце предложения это скорее «жазу» (писать), а не «жаз» (лето). */
function sortOptions(options: Option[], word: string, sentence: string): Option[] {
  const verbFirst = endsSentence(word, sentence);
  const rank = (o: Option) => ((o.cut || verbFirst) && (o.kind === "verb") !== verbFirst ? 1 : 0);
  return [...options].sort((a, b) => rank(a) - rank(b) || (a.cut ?? 0) - (b.cut ?? 0));
}

const toInfo = (o: Option): WordInfo => ({
  isKazakhWord: o.isKazakhWord,
  lemma: o.lemma,
  root: o.root,
  translations: o.translations,
  rootTranslations: o.rootTranslations,
  example: o.example,
  exampleTranslation: o.exampleTranslation,
});

/** Ищет без Gemini. Пустой options — не нашлось. */
export async function findWord(word: string, sentence: string): Promise<Lookup> {
  const form = word.toLowerCase();
  const cached = await readEntry(form);
  if (cached) {
    return {
      source: cached.source,
      options: sortOptions(cached.options, form, sentence).map(toInfo),
    };
  }
  const { options, english } = await searchWiktionary(form);
  if (options.length > 0) await writeEntry(form, { source: "wiktionary", options });
  return {
    source: "wiktionary",
    options: sortOptions(options, form, sentence).map(toInfo),
    english: english || undefined,
  };
}

/** Спрашивает Gemini и запоминает ответ, чтобы второй раз не тратить лимит. */
export async function askGemini(
  apiKey: string | null,
  word: string,
  sentence: string,
): Promise<Lookup> {
  const form = word.toLowerCase();
  const [info, old] = await Promise.all([lookupWord(apiKey, word, sentence), readEntry(form)]);
  // Другие значения того же слова не теряем: «ат» — и «имя», и «лошадь»
  const same = old?.options.find((o) => o.lemma === info.lemma);
  const merged: WordInfo = {
    ...info,
    translations: [...new Set([...info.translations, ...(same?.translations ?? [])])].slice(0, 5),
  };
  await writeEntry(form, { source: "gemini", options: [merged] });
  return { source: "gemini", options: [merged] };
}
