"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { openFresh } from "@/components/log-out";
import { CodeField } from "@/components/code-field";
import { PasswordField } from "@/components/password-field";
import { enterCode, login, type CodeState, type LoginState } from "./actions";

const initialState: LoginState = { ok: false, needCode: false, message: "", login: "" };
const initialCode: CodeState = { ok: false, message: "" };

function CodeForm() {
  const [state, formAction, pending] = useActionState(enterCode, initialCode);
  useEffect(() => {
    if (state.ok) openFresh("/");
  }, [state.ok]);

  const busy = pending || state.ok;
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <CodeField
        label="Код из приложения"
        hint="Нет телефона под рукой? Впиши один из запасных кодов."
        autoFocus
      />
      <button disabled={busy} className="btn">
        {busy ? "Проверяю…" : "Войти"}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-danger">
        {state.message}
      </p>
      <button
        type="button"
        onClick={() => openFresh("/login")}
        className="self-start text-sm text-muted underline"
      >
        Начать вход заново
      </button>
    </form>
  );
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  // Полная перезагрузка: Next.js не покажет страницы, открытые до входа
  useEffect(() => {
    if (state.ok) openFresh("/");
  }, [state.ok]);

  if (state.needCode) return <CodeForm />;

  const busy = pending || state.ok;
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Имя
        <input
          name="login"
          required
          defaultValue={state.login}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="field font-normal"
        />
      </label>
      <PasswordField name="password" label="Пароль" autoComplete="current-password" />
      <button disabled={busy} className="btn">
        {busy ? "Вхожу…" : "Войти"}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-danger">
        {state.message}
      </p>
      <p className="text-sm text-muted">
        Нет аккаунта?{" "}
        <Link href="/register" className="marker font-semibold text-ink">
          Зарегистрироваться
        </Link>
      </p>
    </form>
  );
}
