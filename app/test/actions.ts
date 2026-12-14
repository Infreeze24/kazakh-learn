"use server";

import { recordAnswer } from "@/lib/answers";
import { answerDaily } from "@/lib/daily";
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
