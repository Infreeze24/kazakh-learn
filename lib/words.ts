// Работа с таблицей words. Только для сервера.
import { getSupabase } from "./supabase";
import type { NewWord, SavedWord } from "./word-types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
export async function listWordsForText(textId: string): Promise<SavedWord[]> {
  if (!UUID.test(textId)) return [];
  const { data, error } = await db()
    .from("words")
    .select("*")
    .eq("text_id", textId)
    .order("created_at");
  if (error) throw new WordError(error.message);
  return (data as Row[]).map(toWord);
}

export async function createWord(input: NewWord): Promise<SavedWord> {
  if (!UUID.test(input.textId)) throw new WordError("Текст не найден.");
  const { data, error } = await db()
    .from("words")
    .insert({
      text_id: input.textId,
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
    // 23505 — нарушено правило «одно слово на текст»
    if (error.code === "23505") {
      throw new WordError(`Слово «${input.lemma}» уже сохранено из этого текста.`);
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

export async function deleteWord(id: string): Promise<void> {
  if (!UUID.test(id)) return;
  const { error } = await db().from("words").delete().eq("id", id);
  if (error) throw new WordError("Не получилось удалить слово.");
}
