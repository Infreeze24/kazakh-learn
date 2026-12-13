import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getText } from "@/lib/texts";
import { listWordsForText } from "@/lib/words";
import type { SavedWord } from "@/lib/word-types";
import { DeleteButton } from "./delete-button";
import { TextReader } from "./text-reader";

async function TextView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  let text;
  try {
    text = await getText(user.id, id);
  } catch {
    return (
      <p className="note border-warn-line bg-warn-bg text-warn-ink">
        Не получилось загрузить текст: база данных не подключена или не
        отвечает.
      </p>
    );
  }
  if (!text) notFound();

  // Слова из этого текста. Если не загрузились — текст всё равно показываем.
  let words: SavedWord[] = [];
  try {
    words = await listWordsForText(user.id, text.id);
  } catch {
    // пустой список
  }

  return (
    <>
      <h1 className="font-display text-3xl font-bold leading-tight text-ink">
        {text.title}
      </h1>
      {/* key: если набор слов в базе изменился, страница берёт свежий список */}
      <TextReader key={words.map((w) => w.id).join()} textId={text.id} content={text.content} initialWords={words} />
      <DeleteButton id={text.id} />
    </>
  );
}

export default function TextPage({ params }: PageProps<"/texts/[id]">) {
  return (
    <main className="flex flex-col gap-6">
      <Link href="/texts" className="self-start text-sm font-semibold text-accent">
        <span className="marker">← Мои тексты</span>
      </Link>
      <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
        <TextView params={params} />
      </Suspense>
    </main>
  );
}
