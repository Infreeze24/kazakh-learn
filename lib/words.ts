// Работа с таблицей words. Только для сервера.
// Каждый запрос обязан отбирать записи по user_id (см. lib/texts.ts).
import { getSupabase } from "./supabase";
import { OWN_WORDS, OWN_WORDS_TITLE, type NewWord, type SavedWord } from "./word-types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_WORDS = 5000; // на одного пользователя: место в бесплатной базе ограничено

/** Ошибка с текстом, который можно показать пользователю. */
export class WordError extends Error {}

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new WordError("База данных не подключена.");
  return supabase;
}

type Row = Record<string, unknown>;
const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);

function toWord(row: Row): SavedWord {
  const lemma = String(row.lemma ?? "");
  return {
    id: String(row.id),
    word: String(row.word ?? ""),
    lemma,
    root: String(row.root ?? "") || lemma,
    translations: list(row.translations),
    rootTranslations: list(row.root_translations),
    example: String(row.example ?? ""),
    exampleTranslation: String(row.example_translation ?? ""),
    context: String(row.context ?? ""),
    stage: Number(row.stage ?? 1),
  };
}

/** Слова, сохранённые из одного текста. */
export async function listWordsForText(userId: string, textId: string): Promise<SavedWord[]> {
  if (!UUID.test(textId)) return [];
  const { data, error } = await db()
    .from("words")
    .select("*")
    .eq("text_id", textId)
    .eq("user_id", userId)
    .order("created_at");
  if (error) throw new WordError(error.message);
  return (data as Row[]).map(toWord);
}

export async function createWord(userId: string, input: NewWord): Promise<SavedWord> {
  // Слово можно сохранить только к своему тексту
  const { data: text } = UUID.test(input.textId)
    ? await db().from("texts").select("id").eq("id", input.textId).eq("user_id", userId).maybeSingle()
    : { data: null };
  if (!text) throw new WordError("Текст не найден.");
  return insertWord(userId, input.textId, input);
}

/** Слово, которое человек добавил сам, без текста. */
export async function createOwnWord(
  userId: string,
  input: Omit<NewWord, "textId">,
): Promise<SavedWord> {
  const { data, error } = await db()
    .from("words")
    .select("id")
    .eq("user_id", userId)
    .eq("lemma", input.lemma)
    .limit(1);
  if (error) throw new WordError("Не получилось сохранить слово: база не отвечает.");
  if (data.length > 0) throw new WordError(`Слово «${input.lemma}» уже есть в твоём словаре.`);
  return insertWord(userId, null, input);
}

async function insertWord(
  userId: string,
  textId: string | null,
  input: Omit<NewWord, "textId">,
): Promise<SavedWord> {
  const { count } = await db()
    .from("words")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if ((count ?? 0) >= MAX_WORDS) {
    throw new WordError(`Можно хранить до ${MAX_WORDS} слов. Удали те, что уже знаешь.`);
  }
  const { data, error } = await db()
    .from("words")
    .insert({
      user_id: userId,
      text_id: textId,
      word: input.word,
      lemma: input.lemma,
      root: input.root,
      translations: input.translations,
      root_translations: input.rootTranslations,
      example: input.example,
      example_translation: input.exampleTranslation,
      context: input.context,
    })
    .select("*")
    .single();

  if (error) {
    // 23505 — нарушено правило «одно слово на текст» (или одно своё слово)
    if (error.code === "23505") {
      throw new WordError(
        textId
          ? `Слово «${input.lemma}» уже сохранено из этого текста.`
          : `Слово «${input.lemma}» уже есть в твоём словаре.`,
      );
    }
    // 23502 — база ещё требует текст: не выполнен блок «свои слова» из supabase/schema.sql
    if (error.code === "23502") {
      throw new WordError("Свои слова пока не включены в базе. Хозяину сайта нужно обновить таблицу слов.");
    }
    // PGRST204 / 42703 — в таблице нет нового столбца
    if (error.code === "PGRST204" || error.code === "42703") {
      throw new WordError(
        "В базе нет новых столбцов (корень, пример). Выполни SQL из supabase/schema.sql.",
      );
    }
    console.error("createWord failed", error);
    throw new WordError("Не получилось сохранить слово: база не отвечает.");
  }
  return toWord(data as Row);
}

export async function deleteWord(userId: string, id: string): Promise<void> {
  if (!UUID.test(id)) return;
  const { error } = await db().from("words").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new WordError("Не получилось удалить слово.");
}

/** Слова одного текста или добавленные вручную (textId — OWN_WORDS). */
export type WordGroup = { textId: string; title: string; words: SavedWord[] };

/** Все слова пользователя: сначала добавленные вручную, потом по текстам (от новых к старым). */
export async function listWordGroups(userId: string): Promise<WordGroup[]> {
  const { data, error } = await db()
    .from("words")
    .select("*, texts(title, created_at)")
    .eq("user_id", userId)
    .order("created_at");
  if (error) throw new WordError(error.message);

  const groups = new Map<string, WordGroup & { createdAt: string }>();
  for (const row of data as Row[]) {
    const textId = row.text_id ? String(row.text_id) : OWN_WORDS;
    const text = (row.texts ?? {}) as Row;
    let group = groups.get(textId);
    if (!group) {
      group = {
        textId,
        title: textId === OWN_WORDS ? OWN_WORDS_TITLE : String(text.title ?? "Без названия"),
        createdAt: String(text.created_at ?? ""),
        words: [],
      };
      groups.set(textId, group);
    }
    group.words.push(toWord(row));
  }
  return [...groups.values()]
    .sort(
      (a, b) =>
        Number(b.textId === OWN_WORDS) - Number(a.textId === OWN_WORDS) ||
        b.createdAt.localeCompare(a.createdAt),
    )
    .map(({ textId, title, words }) => ({ textId, title, words }));
}

export type WordPatch = {
  translations: string[];
  root: string;
  rootTranslations: string[];
};

/** Правка перевода и корня уже сохранённого слова. */
export async function updateWord(userId: string, id: string, patch: WordPatch): Promise<SavedWord> {
  if (!UUID.test(id)) throw new WordError("Слово не найдено.");
  const { data, error } = await db()
    .from("words")
    .update({
      translations: patch.translations,
      root: patch.root,
      root_translations: patch.rootTranslations,
    })
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) {
    if (error.code === "PGRST204" || error.code === "42703") {
      throw new WordError(
        "В базе нет новых столбцов (корень, пример). Выполни SQL из supabase/schema.sql.",
      );
    }
    console.error("updateWord failed", error);
    throw new WordError("Не получилось сохранить правку.");
  }
  return toWord(data as Row);
}
