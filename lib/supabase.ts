// Подключение к базе Supabase. Только для сервера:
// секретный ключ нельзя использовать в компонентах с "use client".
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Возвращает клиент базы или null, если ключи ещё не вписаны в .env.local. */
export function getSupabase(): SupabaseClient | null {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!rawUrl || !key) return null;

  // Нужен только адрес проекта. Если скопирован адрес с хвостом
  // (например, .../rest/v1/), хвост отбрасываем.
  let url: string;
  try {
    url = new URL(rawUrl).origin;
  } catch {
    return null;
  }

  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export type DbStatus = "ok" | "no-keys" | "no-tables" | "error";

/** Проверяет, что база отвечает и таблицы созданы. */
export async function checkDatabase(): Promise<DbStatus> {
  const supabase = getSupabase();
  if (!supabase) return "no-keys";

  try {
    // Обычный запрос одной строки: в отличие от запроса «только заголовки»,
    // он возвращает текст ошибки, если адрес или ключ неверные.
    const { error } = await supabase.from("texts").select("id").limit(1);
    if (!error) return "ok";
    // PGRST205 / 42P01 — таблица не найдена
    if (error.code === "PGRST205" || error.code === "42P01") return "no-tables";
    return "error";
  } catch {
    return "error";
  }
}
