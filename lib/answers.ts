// История ответов в тестах (таблица answers). Только для сервера.
import { getSupabase } from "./supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Пишет ответ в историю. Верный ответ поднимает уровень слова: справился с лёгким —
 * уровень 2, с нормальным — 3. Ошибка уровень не снижает.
 */
export async function recordAnswer(
  userId: string,
  wordId: string,
  stage: number,
  correct: boolean,
): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !UUID.test(wordId) || ![1, 2, 3].includes(stage)) return false;
  // Отвечать можно только за своё слово
  const { data: word } = await supabase
    .from("words")
    .select("lemma")
    .eq("id", wordId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!word) return false;

  const { error } = await supabase
    .from("answers")
    .insert({ word_id: wordId, stage, correct });
  if (error) {
    console.error("recordAnswer failed", error);
    return false;
  }
  if (!correct) return true;

  const next = Math.min(3, stage + 1);
  // Одно слово может быть сохранено из нескольких текстов — уровень у него общий
  const { error: stageError } = await supabase
    .from("words")
    .update({ stage: next })
    .eq("user_id", userId)
    .eq("lemma", word.lemma)
    .lt("stage", next);
  if (stageError) console.error("stage update failed", stageError);
  return !stageError;
}
