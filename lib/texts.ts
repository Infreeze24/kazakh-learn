// Работа с таблицей texts. Только для сервера.
// База пускает наш сервер ко всем строкам, поэтому каждый запрос обязан
// отбирать записи по user_id — иначе будут видны чужие тексты.
import { getSupabase } from "./supabase";

export type TextSummary = {
  id: string;
  title: string;
  created_at: string;
};

export type TextFull = TextSummary & { content: string };

export const MAX_TITLE_LENGTH = 120;
export const MAX_CONTENT_LENGTH = 20000;
export const MAX_TEXTS = 200; // на одного пользователя: место в бесплатной базе ограничено

/** Ошибка с текстом, который можно показать пользователю. */
export class TextError extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("База данных не подключена");
  return supabase;
}

/** Все тексты, новые сверху. */
export async function listTexts(userId: string): Promise<TextSummary[]> {
  const { data, error } = await db()
    .from("texts")
    .select("id, title, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

/** Один текст или null, если такого нет. */
export async function getText(userId: string, id: string): Promise<TextFull | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await db()
    .from("texts")
    .select("id, title, content, created_at")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Сохраняет текст и возвращает его id. */
export async function createText(userId: string, title: string, content: string): Promise<string> {
  const { count } = await db()
    .from("texts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if ((count ?? 0) >= MAX_TEXTS) {
    throw new TextError(`Можно хранить до ${MAX_TEXTS} текстов. Удали ненужные.`);
  }
  const { data, error } = await db()
    .from("texts")
    .insert({ user_id: userId, title, content })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

/** Удаляет текст. Его слова удалятся сами (on delete cascade в схеме). */
export async function deleteText(userId: string, id: string): Promise<void> {
  if (!UUID.test(id)) return;
  const { error } = await db().from("texts").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new Error(error.message);
}
