import { Suspense } from "react";
import { connection } from "next/server";
import { listWordGroups, type WordGroup } from "@/lib/words";
import { Quiz } from "./quiz";

// В адресе можно указать текст: /test?text=ID — тогда он уже отмечен.
async function QuizLoader({ searchParams }: Pick<PageProps<"/test">, "searchParams">) {
  await connection(); // слова читаем при каждом открытии страницы
  const { text } = await searchParams;

  let groups: WordGroup[];
  try {
    groups = await listWordGroups();
  } catch {
    return (
      <p className="note border-warn-line bg-warn-bg text-warn-ink">
        Не получилось загрузить слова: база данных не подключена или не
        отвечает.
      </p>
    );
  }
  const textId = groups.some((g) => g.textId === text) ? String(text) : null;
  return <Quiz key={textId} groups={groups} initialTextId={textId} />;
}

export default function TestPage({ searchParams }: PageProps<"/test">) {
  return (
    <main className="flex flex-col gap-7">
      <header className="flex flex-col gap-2">
        <p className="font-hand text-2xl leading-none text-accent" lang="kk">
          өзіңді тексер
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          <span className="hl">Тест</span>
        </h1>
      </header>
      <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
        <QuizLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
