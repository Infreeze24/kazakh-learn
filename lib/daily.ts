// Ежедневный тест: какие слова пора повторить. Только для сервера.
import { recordAnswer } from "./answers";
import type { QuizEntry, QuizLevel } from "./quiz";
import { daysUntil, dueAfter, nextInterval } from "./schedule";
import { getSupabase } from "./supabase";

export const DAILY_SIZE = 10;

/** Слово для повторения. level — уровень слова: от него зависит вид вопроса. */
export type DailyEntry = QuizEntry & { wordId: string; level: QuizLevel };

export type Daily = {
  due: DailyEntry[]; // пора повторить: сначала старые слова, потом новые
  all: QuizEntry[]; // весь словарь — для неверных вариантов
  left: number; // сколько осталось до дневной нормы
  doneToday: number;
  nextInDays: number | null; // через сколько дней появятся следующие слова
};

type Row = {
  id: string;
  lemma: string;
  translations: string[] | null;
  example: string | null;
  example_translation: string | null;
  stage: number;
  interval_days: number;
  due_at: string;
  created_at: string;
};

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("База данных не подключена.");
  return supabase;
}

/**
 * Слово могло быть сохранено из нескольких текстов. Учим его один раз и берём
 * запись, где оно выучено лучше.
 */
function unique(rows: Row[]): Row[] {
  const map = new Map<string, Row>();
  for (const row of rows) {
    const known = map.get(row.lemma);
    if (!known || row.interval_days > known.interval_days) map.set(row.lemma, row);
  }
  return [...map.values()];
}

export async function getDaily(userId: string): Promise<Daily> {
  const { data, error } = await db()
    .from("words")
    .select("id, lemma, translations, example, example_translation, stage, interval_days, due_at, created_at")
    .eq("user_id", userId)
    .order("created_at");
  if (error) throw new Error(error.message);

  const now = Date.now();
  const rows = unique((data as Row[]).filter((r) => r.translations?.length));
  const toEntry = (r: Row): DailyEntry => ({
    key: r.lemma,
    wordId: r.id,
    translations: r.translations ?? [],
    example: r.example ?? "",
    exampleTranslation: r.example_translation ?? "",
    level: Math.min(3, Math.max(1, r.stage)) as QuizLevel,
  });

  const time = (r: Row) => Date.parse(r.due_at);
  const isNew = (r: Row) => (r.interval_days === 0 ? 1 : 0);
  const due = rows
    .filter((r) => time(r) <= now)
    .sort((a, b) => isNew(a) - isNew(b) || time(a) - time(b));
  // Срок всегда отсчитан от дня ответа, поэтому по нему видно, что отвечали сегодня
  const doneToday = rows.filter(
    (r) => r.interval_days > 0 && time(r) === dueAfter(now, r.interval_days),
  ).length;
  const later = rows.filter((r) => time(r) > now).map(time);

  return {
    due: due.map(toEntry),
    all: rows.map(toEntry),
    left: Math.min(due.length, Math.max(0, DAILY_SIZE - doneToday)),
    doneToday,
    nextInDays: later.length ? Math.max(1, daysUntil(now, Math.min(...later))) : null,
  };
}

/** Записывает ответ и назначает день следующего повторения. */
export async function answerDaily(
  userId: string,
  wordId: string,
  stage: number,
  correct: boolean,
): Promise<boolean> {
  const { data: word } = await db()
    .from("words")
    .select("lemma")
    .eq("id", wordId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!word) return false;
  const { data: rows } = await db()
    .from("words")
    .select("lemma, interval_days, due_at")
    .eq("user_id", userId)
    .eq("lemma", word.lemma);
  const [best] = unique((rows ?? []) as Row[]);
  const now = Date.now();
  // На это слово сегодня уже ответили (например, в другой вкладке)
  if (!best || Date.parse(best.due_at) > now) return Boolean(best);

  if (!(await recordAnswer(userId, wordId, stage, correct))) return false;
  const days = nextInterval(best.interval_days, correct);
  const { error } = await db()
    .from("words")
    .update({ interval_days: days, due_at: new Date(dueAfter(now, days)).toISOString() })
    .eq("user_id", userId)
    .eq("lemma", word.lemma);
  if (error) console.error("answerDaily failed", error);
  return !error;
}
