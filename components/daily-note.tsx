import Link from "next/link";
import { getDaily, type Daily } from "@/lib/daily";
import { inDays, plural } from "@/lib/plural";
import { minEntries } from "@/lib/quiz";
import { requireUser } from "@/lib/session";

/** Приглашение на ежедневный тест: на главной странице. */
export async function DailyNote() {
  const user = await requireUser();
  let daily: Daily;
  try {
    daily = await getDaily(user.id);
  } catch {
    return null; // о проблемах с базой скажет сама страница
  }
  if (daily.all.length < minEntries(1)) return null;

  if (daily.left === 0) {
    return (
      <p className="note self-start border-ok-line bg-ok-bg text-ok-ink">
        На сегодня всё.
        {daily.nextInDays && daily.due.length === 0 && ` Следующие слова — ${inDays(daily.nextInDays)}.`}
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <p className="text-ink">
        <span className="font-hand text-3xl leading-none text-accent">на сегодня:</span>{" "}
        <b className="font-display text-xl">
          {daily.left} {plural(daily.left, "слово", "слова", "слов")}
        </b>
      </p>
      <Link href="/test/today" className="btn">
        {daily.doneToday > 0 ? "Продолжить" : "Повторить"}
      </Link>
    </div>
  );
}
