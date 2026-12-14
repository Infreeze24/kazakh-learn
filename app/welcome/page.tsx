import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { alternates: { canonical: "/welcome" } };

const STEPS = [
  {
    title: "Вставь текст",
    text: "Любой текст на казахском: из учебника, новостей или песни. Можно снять страницу на телефон.",
  },
  {
    title: "Нажми на слово",
    text: "Сайт найдёт начальную форму, корень и перевод. Если что-то не так, поправь сам и сохрани.",
  },
  {
    title: "Повторяй",
    text: "Ежедневный тест сам решает, какие слова пора вспомнить: трудные чаще, знакомые реже.",
  },
];

/** Главная для тех, кто ещё не вошёл. Сюда отправляет proxy.ts. */
export default function WelcomePage() {
  return (
    <main className="flex flex-col gap-9">
      <header className="flex flex-col gap-3">
        <p className="-rotate-2 self-start font-hand text-3xl leading-none text-accent" lang="kk">
          Қош келдің!
        </p>
        <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
          Казахские слова из <span className="hl">твоих текстов</span>
        </h1>
        <p className="text-muted">
          Читаешь то, что интересно, отмечаешь непонятные слова и запоминаешь их за несколько минут
          в день. Бесплатно и без рекламы.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/register" className="btn">
            Начать
          </Link>
          <Link href="/login" className="choice">
            У меня есть аккаунт
          </Link>
        </div>
      </header>

      <ol className="stagger grid gap-7 pt-2 sm:grid-cols-3 sm:gap-5">
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <div className="card">
              <span className="font-hand text-3xl leading-none text-accent">{i + 1}.</span>
              <h2 className="font-display text-xl font-bold text-ink">
                <span className="marker">{step.title}</span>
              </h2>
              <p className="text-sm text-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="flex flex-col gap-3">
        <h2 className="font-hand text-3xl leading-none text-accent">а ещё</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-ink">
          <li>Вордл из твоих собственных слов, с казахской клавиатурой.</li>
          <li>Три уровня теста: от выбора перевода до написания слова по-казахски.</li>
          <li>Слова одинаковые на телефоне и на компьютере.</li>
          <li>
            Для аккаунта нужны только имя и пароль.{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              Какие данные хранятся
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
