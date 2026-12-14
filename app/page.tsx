import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { DailyNote } from "@/components/daily-note";
import { checkDatabase, type DbStatus } from "@/lib/supabase";

const sections: { title: string; text: string; href?: string }[] = [
  {
    title: "Мои тексты",
    href: "/texts",
    text: "Вставь казахский текст и отметь слова, которые не понимаешь.",
  },
  {
    title: "Мои слова",
    href: "/words",
    text: "Все отмеченные слова и их корни с переводом, по текстам, из которых они взяты.",
  },
  {
    title: "Тест",
    href: "/test",
    text: "Слова на сегодня или свободный тест: слова и корни, сложность выбираешь сам.",
  },
];

const dbMessages: Record<DbStatus, { text: string; ok: boolean }> = {
  ok: { text: "База данных подключена", ok: true },
  "no-keys": {
    text: "База не подключена: впиши SUPABASE_URL и SUPABASE_SECRET_KEY в .env.local",
    ok: false,
  },
  "no-tables": {
    text: "База отвечает, но таблиц нет: выполни supabase/schema.sql в SQL Editor",
    ok: false,
  },
  error: {
    text: "База не отвечает: проверь адрес и ключ Supabase",
    ok: false,
  },
};

// Статус базы проверяем при каждом открытии страницы, а не один раз при сборке.
// connection() говорит Next.js: «дождись настоящего запроса».
async function DatabaseStatus() {
  await connection();
  const db = dbMessages[await checkDatabase()];
  if (db.ok) return <DailyNote />; // всё работает — вместо статуса зовём на тест

  return (
    <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">{db.text}</p>
  );
}

export default function Home() {
  return (
    <main className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="-rotate-2 self-start font-hand text-3xl leading-none text-accent" lang="kk">
          Қош келдің!
        </p>
        <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
          Учим казахские слова из <span className="hl">твоих текстов</span>
        </h1>
        <p className="text-muted">
          Читай, отмечай непонятные слова и повторяй их каждый день.
        </p>
      </header>

      {/* Suspense показывает заглушку, пока база отвечает */}
      <Suspense
        fallback={
          <p className="note self-start border-line text-muted">
            Смотрю, что повторить сегодня…
          </p>
        }
      >
        <DatabaseStatus />
      </Suspense>

      <ul className="stagger grid gap-7 pt-2 sm:grid-cols-3 sm:gap-5">
        {sections.map((s, i) => {
          const inner = (
            <>
              <span className="font-hand text-3xl leading-none text-accent">
                {i + 1}.
              </span>
              <h2 className="font-display text-xl font-bold text-ink">
                <span className="marker">{s.title}</span>
              </h2>
              <p className="text-sm text-muted">{s.text}</p>
              <span className={`mt-auto pt-2 ${s.href ? "text-sm font-semibold text-accent" : "font-hand text-xl leading-none text-muted"}`}>
                {s.href ? "открыть →" : "скоро"}
              </span>
            </>
          );
          return (
            <li key={s.title}>
              {s.href ? (
                <Link href={s.href} className="card">
                  {inner}
                </Link>
              ) : (
                <div className="card">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
