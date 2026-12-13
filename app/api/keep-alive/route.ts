// «Будильник» для базы. Бесплатный проект Supabase ставят на паузу, если им
// неделю почти не пользуются. Раз в день Vercel открывает этот адрес
// (расписание — в vercel.json), и сервер читает по строке из таблиц.
// Адрес открыт без входа, поэтому данные в ответ не попадают.
import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";

const TABLES = ["texts", "words", "answers", "dictionary"];

export async function GET() {
  await connection(); // каждый раз настоящий запрос, а не готовый ответ

  const supabase = getSupabase();
  if (!supabase) {
    console.error("keep-alive: нет ключей Supabase");
    return Response.json({ ok: false }, { status: 500 });
  }

  for (const table of TABLES) {
    const { error } = await supabase.from(table).select("*").limit(1);
    if (error) {
      console.error("keep-alive failed", table, error.code);
      return Response.json({ ok: false }, { status: 500 });
    }
  }
  return Response.json({ ok: true });
}
