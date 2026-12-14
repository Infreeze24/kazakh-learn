"use server";

import { getDaily } from "@/lib/daily";
import { minEntries } from "@/lib/quiz";
import { getUser } from "@/lib/session";

/** Сколько слов ждёт сегодня. null — узнать не получилось, спросим позже. */
export async function dailyOfferAction(): Promise<{ left: number; started: boolean } | null> {
  try {
    const user = await getUser();
    if (!user) return null;
    const daily = await getDaily(user.id);
    const enough = daily.all.length >= minEntries(1);
    return { left: enough ? daily.left : 0, started: daily.doneToday > 0 };
  } catch {
    return null;
  }
}
