// Ограничение числа попыток (таблица limits). Только для сервера.
import { headers } from "next/headers";
import { sign } from "./secrets";
import { getSupabase } from "./supabase";

/** true — можно продолжать. Если счётчик не отвечает, не пускаем: так безопаснее. */
export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  const { data, error } =
    (await getSupabase()?.rpc("hit_limit", { p_key: key, p_max: max, p_seconds: seconds })) ?? {};
  if (error) console.error("hit_limit failed", error.code);
  return data === true;
}

/** Метка адреса посетителя. Сам IP-адрес в базу не попадает. */
export async function visitor(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  return sign("ip", ip).slice(0, 22);
}
