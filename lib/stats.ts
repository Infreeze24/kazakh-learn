// Цифры для страницы хозяина (/admin). Только для сервера.
// Тексты и слова людей сюда не попадают — только их количество.
import { getSupabase } from "./supabase";

/** Отметка приходит раз в минуту; две пропущенные — человек ушёл. */
const ONLINE_MS = 150_000;

type Row = {
  name: string;
  created_at: string;
  last_seen_at: string | null;
  texts: number;
  words: number;
  answers: number;
};
type Raw = {
  registered: number;
  registered_week: number;
  active_today: number;
  active_week: number;
  texts: number;
  words: number;
  answers: number;
  answers_today: number;
  dictionary: number;
  two_step: number;
  db_bytes: number;
  users: Row[];
};
export type Person = Omit<Row, "created_at" | "last_seen_at"> & {
  since: string;
  seen: string;
  online: boolean;
};
export type Stats = Omit<Raw, "users"> & { people: Person[]; replyMs: number; time: string };

const ZONE = { timeZone: "Asia/Almaty" } as const;
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("ru-RU", { ...ZONE, day: "2-digit", month: "2-digit", year: "numeric" });

function ago(iso: string | null, now: number): string {
  if (!iso) return "ещё не отмечался";
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} ч назад`;
  return day(iso);
}

/** "no-setup" — в Supabase ещё не выполнен последний блок schema.sql. */
export async function getStats(): Promise<Stats | "no-setup" | "down"> {
  const supabase = getSupabase();
  if (!supabase) return "down";
  const start = performance.now();
  const { data, error } = await supabase.rpc("site_stats");
  if (error) {
    console.error("getStats failed", error.code, error.message);
    return error.code === "PGRST202" || error.code === "42883" ? "no-setup" : "down";
  }
  const { users, ...totals } = data as Raw;
  const now = Date.now();
  return {
    ...totals,
    replyMs: Math.round(performance.now() - start),
    time: new Date(now).toLocaleTimeString("ru-RU", ZONE),
    people: users.map(({ created_at, last_seen_at, ...rest }) => ({
      ...rest,
      since: day(created_at),
      seen: ago(last_seen_at, now),
      online: last_seen_at !== null && now - Date.parse(last_seen_at) < ONLINE_MS,
    })),
  };
}
