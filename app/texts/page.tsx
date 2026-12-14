import { Suspense } from "react";
import Link from "next/link";
import { getUser, requireUser } from "@/lib/session";
import { MAX_CONTENT_LENGTH, listTexts, type TextSummary } from "@/lib/texts";
import { AddTextForm } from "./add-text-form";

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Almaty",
});

/** В браузер уходит только «да» или «нет», сам ключ остаётся на сервере. */
async function hasGemini(): Promise<boolean> {
  return Boolean((await getUser())?.geminiKey);
}

async function TextList() {
  const user = await requireUser();

  let texts: TextSummary[];
  try {
    texts = await listTexts(user.id);
  } catch {
    return (
      <p className="note border-warn-line bg-warn-bg text-warn-ink">
        Не получилось загрузить тексты: база данных не подключена или не
        отвечает.
      </p>
    );
  }

  if (texts.length === 0) {
    return <p className="text-muted">Пока нет ни одного текста.</p>;
  }

  return (
    <ul className="stagger flex flex-col">
      {texts.map((t) => (
        <li key={t.id}>
          <Link
            href={`/texts/${t.id}`}
            className="row"
          >
            <span className="marker font-display text-lg font-semibold text-ink">{t.title}</span>
            <span className="shrink-0 font-hand text-lg leading-none text-muted">
              {dateFormat.format(new Date(t.created_at))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function TextsPage() {
  return (
    <main className="flex flex-col gap-9">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold text-ink">
          <span className="hl">Мои тексты</span>
        </h1>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-hand text-3xl leading-none text-accent">добавить текст</h2>
        <AddTextForm maxLength={MAX_CONTENT_LENGTH} hasGemini={hasGemini()} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-hand text-3xl leading-none text-accent">сохранённые</h2>
        <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
          <TextList />
        </Suspense>
      </section>
    </main>
  );
}
