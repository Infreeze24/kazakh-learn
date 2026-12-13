"use server";

import { recordAnswer } from "@/lib/answers";
import { requireSession } from "@/lib/session";

/** Записывает ответ в историю. Возвращает false, если не получилось. */
export async function saveAnswerAction(
  wordId: string,
  stage: number,
  correct: boolean,
): Promise<boolean> {
  await requireSession();
  return recordAnswer(String(wordId), Number(stage), correct === true);
}
