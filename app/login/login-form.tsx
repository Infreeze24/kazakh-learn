"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { openFresh } from "@/components/log-out";
import { PasswordField } from "@/components/password-field";
import { login, type LoginState } from "./actions";

const initialState: LoginState = { ok: false, message: "", login: "" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  // Полная перезагрузка: Next.js не покажет страницы, открытые до входа
  useEffect(() => {
    if (state.ok) openFresh("/");
  }, [state.ok]);

  const busy = pending || state.ok;
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Имя или почта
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
