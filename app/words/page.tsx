import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { listWordGroups, type WordGroup } from "@/lib/words";
import { WordBook } from "./word-book";

async function Words() {
  const user = await requireUser();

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

  // Next.js помнит состояние страницы при переходах между вкладками.
  // key меняется вместе с набором слов и их уровнями — тогда список строится заново.
  const key = groups.flatMap((g) => g.words.map((w) => `${w.id}:${w.stage}`)).join();
  return <WordBook key={key} initialGroups={groups} />;
}

export default function WordsPage() {
  return (
    <main className="flex flex-col gap-7">
      <header className="flex flex-col gap-2">
        <p className="font-hand text-2xl leading-none text-accent" lang="kk">
          менің сөздерім
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          <span className="hl">Мои слова</span>
        </h1>
      </header>
      <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
        <Words />
      </Suspense>
    </main>
  );
}
