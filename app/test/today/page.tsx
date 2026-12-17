import { Suspense } from "react";
import Link from "next/link";
import { getDaily, type Daily } from "@/lib/daily";
import { minEntries } from "@/lib/quiz";
import { requireUser } from "@/lib/session";
import { DailyTest } from "./daily-test";

async function DailyLoader() {
  const user = await requireUser();
  let daily: Daily;
  try {
    daily = await getDaily(user.id);
  } catch {
    return (
      <p className="note border-warn-line bg-warn-bg text-warn-ink">
        Не получилось загрузить слова: база данных не отвечает.
      </p>
    );
  }
  if (daily.all.length < minEntries(1)) {
    return (
      <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">
        Для теста нужно {minEntries(1)} разных слова, сейчас {daily.all.length}. Отметь их в{" "}
        <Link href="/texts" className="font-semibold underline underline-offset-4">
          текстах
        </Link>{" "}
        или добавь сам в{" "}
        <Link href="/words" className="font-semibold underline underline-offset-4">
          «Моих словах»
        </Link>
        .
      </p>
    );
  }
  // Ушёл посреди теста и вернулся — key другой, и тест начнётся с оставшихся слов
  return <DailyTest key={daily.due.map((e) => e.wordId).join()} daily={daily} />;
}

export default function TodayPage() {
  return (
    <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
      <DailyLoader />
    </Suspense>
  );
}
