import { Suspense } from "react";
import { connection } from "next/server";
import { checkDatabase, type DbStatus } from "@/lib/supabase";
import { logout } from "./login/actions";

const sections = [
  {
    title: "Мои тексты",
    text: "Вставь казахский текст и отметь слова, которые не понимаешь.",
  },
  {
    title: "Мои слова",
    text: "Все отмеченные слова с переводом, по текстам, из которых они взяты.",
  },
  {
    title: "Тест дня",
    text: "5–10 слов: выбери перевод, выбери казахское слово, напиши перевод сам.",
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

const statusBox = "rounded-lg border px-3 py-2 text-sm";

// Статус базы проверяем при каждом открытии страницы, а не один раз при сборке.
// connection() говорит Next.js: «дождись настоящего запроса».
async function DatabaseStatus() {
  await connection();
  const db = dbMessages[await checkDatabase()];

  return (
    <p
      className={`${statusBox} ${
        db.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-amber-200 bg-amber-50 text-amber-900"
      }`}
    >
      {db.text}
    </p>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-sky-700">kazakh-learn</p>
          <form action={logout}>
            <button className="text-sm text-zinc-500 hover:text-zinc-900">
              Выйти
            </button>
          </form>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Қош келдің! Учим казахские слова из твоих текстов
        </h1>
        <p className="text-zinc-600">
          Читай, отмечай непонятные слова и повторяй их каждый день.
        </p>
      </header>

      {/* Suspense показывает заглушку, пока база отвечает */}
      <Suspense
        fallback={
          <p className={`${statusBox} border-zinc-200 bg-white text-zinc-500`}>
            Проверяю базу данных…
          </p>
        }
      >
        <DatabaseStatus />
      </Suspense>

      <ul className="grid gap-4 sm:grid-cols-3">
        {sections.map((s) => (
          <li
            key={s.title}
            className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4"
          >
            <h2 className="font-semibold text-zinc-900">{s.title}</h2>
            <p className="text-sm text-zinc-600">{s.text}</p>
            <span className="mt-auto text-xs text-zinc-400">скоро</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
