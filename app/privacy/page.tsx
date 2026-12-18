import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Какие данные хранит сайт — Сөзбақ",
  alternates: { canonical: "/privacy" },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-hand text-3xl leading-none text-accent">{title}</h2>
      {children}
    </section>
  );
}

const LIST = "flex list-disc flex-col gap-1.5 pl-5 text-ink";

// Меняешь, что сайт хранит или куда отправляет, — поправь и эту страницу.
export default function PrivacyPage() {
  return (
    <main className="flex flex-col gap-9">
      <header className="flex flex-col gap-3">
        <Link href="/" className="self-start text-sm font-semibold text-accent">
          <span className="marker">← На главную</span>
        </Link>
        <h1 className="font-display text-3xl font-bold text-ink">
          <span className="hl">Какие данные хранит сайт</span>
        </h1>
        <p className="text-muted">
          Сөзбақ — личный учебный проект. Рекламы и чужих счётчиков на нём нет.
        </p>
      </header>

      <Section title="что хранится">
        <ul className={LIST}>
          <li>Имя, которое ты придумал, и пароль в виде хеша: прочитать его не может никто.</li>
          <li>Почта — только у старых аккаунтов. Теперь сайт её не спрашивает.</li>
          <li>Твои тексты, слова и ответы в тестах. Другие пользователи их не видят.</li>
          <li>Ключ Gemini и секрет для кодов входа, если ты их добавил. Оба зашифрованы.</li>
          <li>
            Время, когда ты был на сайте в последний раз. Хозяин сайта видит его, твоё имя и сколько у
            тебя текстов, слов и ответов. Какие страницы ты открывал, не записывается.
          </li>
          <li>Метка вместо IP-адреса, чтобы никто не подбирал пароли.</li>
          <li>
            Общий словарик: около 17 тысяч слов с переводами из{" "}
            <a className="underline" href="https://ru.wiktionary.org/wiki/Категория:Казахский_язык" target="_blank" rel="noreferrer">
              Викисловаря
            </a>{" "}
            (лицензия{" "}
            <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/deed.ru" target="_blank" rel="noreferrer">
              CC BY-SA
            </a>
            ) и найденные слова, без пометки, кто их искал.
          </li>
        </ul>
        <p className="text-sm text-muted">
          Технически хозяин сайта может увидеть тексты и слова в базе, поэтому не вставляй сюда
          личные письма, документы и пароли.
        </p>
      </Section>

      <Section title="куда данные уходят">
        <ul className={LIST}>
          <li>База данных — Supabase, сам сайт — Vercel. Без них он не работает.</li>
          <li>Викисловарь получает слово, на которое ты нажал, но не предложение и не имя.</li>
          <li>
            Gemini от Google получает слово с предложением или фото, только если ты добавил свой
            ключ и сам нажал кнопку. Фото на сайте не сохраняется.
          </li>
        </ul>
      </Section>

      <Section title="в твоём браузере">
        <p className="text-ink">
          Cookie для входа, настройки оформления и свой фон. Чужих cookie нет.
        </p>
      </Section>

      <Section title="как всё удалить">
        <p className="text-ink">
          Открой{" "}
          <Link href="/account" className="underline underline-offset-4">
            «Аккаунт»
          </Link>{" "}
          и нажми «Удалить аккаунт навсегда». Вместе с ним сразу удалятся тексты, слова и ответы.
        </p>
      </Section>
    </main>
  );
}
