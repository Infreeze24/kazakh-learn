"use server";

import { recordAnswer } from "@/lib/answers";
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
