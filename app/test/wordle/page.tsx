import { Suspense } from "react";
import Link from "next/link";
import { toEntries } from "@/lib/quiz";
import { requireUser } from "@/lib/session";
import { playable } from "@/lib/wordle";
import { listWordGroups, type WordGroup } from "@/lib/words";
import { Wordle } from "./wordle";

async function WordleLoader() {
  const user = await requireUser();
  let groups: WordGroup[];
  try {
    groups = await listWordGroups(user.id);
  } catch {
    return (
      <p className="note border-warn-line bg-warn-bg text-warn-ink">
        Не получилось загрузить слова: база данных не отвечает.
      </p>
    );
  }
  const words = playable(toEntries(groups.flatMap((g) => g.words), "words"));
  if (words.length === 0) {
    return (
      <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">
        Загадывать пока нечего: нужны слова от 3 до 10 букв. Отметь их в{" "}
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
  return <Wordle words={words} />;
}

export default function WordlePage() {
  return (
    <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
      <WordleLoader />
    </Suspense>
  );
}
