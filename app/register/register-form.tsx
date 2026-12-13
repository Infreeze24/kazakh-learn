"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { openFresh } from "@/components/log-out";
import { PasswordField } from "@/components/password-field";
import { registerAction, type RegisterState } from "./actions";
import { RobotCheck } from "./robot-check";

const initialState: RegisterState = { ok: false, message: "", email: "", name: "" };

export function RegisterForm() {
  const [attempt, setAttempt] = useState(0);
  const [state, formAction, pending] = useActionState(
    async (prev: RegisterState, data: FormData) => {
      const next = await registerAction(prev, data);
      setAttempt((n) => n + 1); // каждая проверка «Я не робот» годится один раз
      return next;
    },
    initialState,
  );

  useEffect(() => {
    if (state.ok) openFresh("/account");
  }, [state.ok]);

  const busy = pending || state.ok;
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Почта
        <input
          name="email"
          type="email"
          required
          defaultValue={state.email}
          autoComplete="email"
          className="field font-normal"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Имя для входа
        <input
          name="name"
          required
          minLength={3}
          maxLength={20}
          defaultValue={state.name}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="field font-normal"
        />
        <span className="text-xs font-normal text-muted">От 3 до 20 знаков, без пробелов.</span>
      </label>
      <PasswordField
        name="password"
        label="Пароль"
        autoComplete="new-password"
        hint="Не короче 8 знаков. Не бери пароль от почты или других сайтов."
      />
      <RobotCheck key={attempt} />
      <button disabled={busy} className="btn">
        {busy ? "Создаю…" : "Создать аккаунт"}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-danger">
        {state.message}
      </p>
      <p className="text-sm text-muted">
        Уже есть аккаунт?{" "}
        <Link href="/login" className="marker font-semibold text-ink">
          Войти
        </Link>
      </p>
    </form>
  );
}
