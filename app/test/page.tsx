import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { listWordGroups, type WordGroup } from "@/lib/words";
import { Quiz } from "./quiz";

// В адресе можно указать текст: /test?text=ID — тогда он уже отмечен.
async function QuizLoader({ searchParams }: Pick<PageProps<"/test">, "searchParams">) {
  const user = await requireUser();
  const { text } = await searchParams;

  let groups: WordGroup[];
  try {
    groups = await listWordGroups(user.id);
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
    <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
      <QuizLoader searchParams={searchParams} />
    </Suspense>
  );
}
