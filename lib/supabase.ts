// Подключение к базе Supabase. Только для сервера:
// секретный ключ нельзя использовать в компонентах с "use client".
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Возвращает клиент базы или null, если ключи ещё не вписаны в .env.local. */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;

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
    const { error } = await supabase
      .from("texts")
      .select("id", { count: "exact", head: true });
    if (!error) return "ok";
    // PGRST205 / 42P01 — таблица не найдена
    if (error.code === "PGRST205" || error.code === "42P01") return "no-tables";
    return "error";
  } catch {
    return "error";
  }
}
