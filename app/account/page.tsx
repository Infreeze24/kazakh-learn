import { Suspense } from "react";
import Link from "next/link";
import { getRealEmail, hasOwner } from "@/lib/accounts";
import { requireUser } from "@/lib/session";
import { recoveryLeft } from "@/lib/two-step";
import { DeleteForm, GeminiKeyForm, LogoutButton, OwnerForm, PasswordForm } from "./forms";
import { SecondStep } from "./second-step";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-hand text-3xl leading-none text-accent">{title}</h2>
      {children}
    </section>
  );
}

async function Account() {
  const user = await requireUser();
  const [email, owned, left] = await Promise.all([
    getRealEmail(user.id).catch(() => ""),
    hasOwner().catch(() => true),
    recoveryLeft(user.id).catch(() => undefined), // undefined — узнать не получилось
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink">
          <b className="font-display text-xl">{user.name}</b>
          {user.isOwner && <span className="ml-2 font-hand text-xl text-accent">хозяин сайта</span>}
          {email && <span className="block text-sm text-muted">{email}</span>}
        </p>
        <LogoutButton />
      </div>

      {user.isOwner && (
        <Link href="/admin" className="self-start font-semibold text-accent">
          <span className="marker">Пульт: кто на сайте и вся статистика →</span>
        </Link>
      )}

      {!owned && (
        <Section title="это твой сайт?">
          <p className="text-sm text-muted">
            Введи пароль, с которым входил раньше. Старые тексты и слова перейдут в этот
            аккаунт. Сделать это можно один раз.
          </p>
          <OwnerForm />
        </Section>
      )}

      <Section title="ключ Gemini">
        <p className={`note self-start ${user.geminiKey ? "border-ok-line bg-ok-bg text-ok-ink" : "border-warn-line bg-warn-bg text-warn-ink"}`}>
          {user.hasOwnKey
            ? "Работает твой ключ."
            : user.geminiKey
              ? "Работает ключ из настроек сервера. Он только твой."
              : "Ключа нет: слова ищутся в Викисловаре, а Gemini и текст с фото выключены."}
        </p>
        {!user.geminiKey && (
          <ol className="list-decimal pl-5 text-sm text-muted">
            <li>
              Открой{" "}
              <a className="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
                Google AI Studio
              </a>{" "}
              и войди в свой Google-аккаунт.
            </li>
            <li>Нажми «Create API key» и скопируй ключ.</li>
            <li>Вставь его сюда. Сайт хранит ключ зашифрованным и никому не показывает.</li>
          </ol>
        )}
        <GeminiKeyForm hasOwnKey={user.hasOwnKey} />
      </Section>

      <Section title="второй шаг при входе">
        {left === undefined ? (
          <p className="text-sm text-muted">База данных не отвечает. Обнови страницу чуть позже.</p>
        ) : (
          <SecondStep left={left} />
        )}
      </Section>

      <Section title="сменить пароль">
        <PasswordForm />
      </Section>

      <Section title="удалить аккаунт">
        <p className="text-sm text-muted">
          Вместе с ним удалятся все твои тексты, слова и ответы.{" "}
          <Link href="/privacy" className="underline">
            Какие данные хранит сайт
          </Link>
        </p>
        <DeleteForm />
      </Section>
    </>
  );
}

export default function AccountPage() {
  return (
    <main className="flex flex-col gap-9">
      <h1 className="font-display text-3xl font-bold text-ink">
        <span className="hl">Аккаунт</span>
      </h1>
      <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}
