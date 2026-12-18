"use server";

import { recordAnswer } from "@/lib/answers";
import { answerDaily } from "@/lib/daily";
import { isKnownWord } from "@/lib/dictionary";
import { allow } from "@/lib/limits";
import { requireUser } from "@/lib/session";

/** Записывает ответ в историю. Возвращает false, если не получилось. */
export async function saveAnswerAction(
  wordId: string,
  stage: number,
  correct: boolean,
): Promise<boolean> {
  const user = await requireUser();
  return recordAnswer(user.id, String(wordId), Number(stage), correct === true);
}

/** Ответ в ежедневном тесте: ещё и назначает день следующего повторения. */
export async function saveDailyAnswerAction(
  wordId: string,
  stage: number,
  correct: boolean,
): Promise<boolean> {
  const user = await requireUser();
  return answerDaily(user.id, String(wordId), Number(stage), correct === true);
}

const GUESS = /^[а-яёәғқңөұүһі]{3,10}$/;

/** Вордл: настоящее ли это слово. Если проверить не получилось — пропускаем. */
export async function checkGuessAction(word: string): Promise<boolean> {
  const user = await requireUser();
  const guess = String(word ?? "");
  if (!GUESS.test(guess)) return false;
  if (!(await allow(`guess:${user.id}`, 60, 60))) return true;
  return (await isKnownWord(guess)) !== false;
}
