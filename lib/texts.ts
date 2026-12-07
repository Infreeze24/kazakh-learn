// Работа с таблицей texts. Только для сервера.
import { getSupabase } from "./supabase";

export type TextSummary = {
  id: string;
  title: string;
  created_at: string;
};

export type TextFull = TextSummary & { content: string };

export const MAX_TITLE_LENGTH = 120;
export const MAX_CONTENT_LENGTH = 20000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("База данных не подключена");
  return supabase;
}

/** Все тексты, новые сверху. */
export async function listTexts(): Promise<TextSummary[]> {
  const { data, error } = await db()
    .from("texts")
    .select("id, title, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

/** Один текст или null, если такого нет. */
export async function getText(id: string): Promise<TextFull | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await db()
    .from("texts")
    .select("id, title, content, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Сохраняет текст и возвращает его id. */
export async function createText(title: string, content: string): Promise<string> {
  const { data, error } = await db()
    .from("texts")
    .insert({ title, content })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

/** Удаляет текст. Его слова удалятся сами (on delete cascade в схеме). */
export async function deleteText(id: string): Promise<void> {
  if (!UUID.test(id)) return;
  const { error } = await db().from("texts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
