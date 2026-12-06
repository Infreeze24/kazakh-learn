"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initialState: LoginState = { message: "" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="password" className="text-sm font-medium text-zinc-700">
        Пароль
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 outline-none focus:border-sky-600"
      />
      <button
        disabled={pending}
        className="rounded-lg bg-sky-700 px-3 py-2 font-medium text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {pending ? "Проверяю…" : "Войти"}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-red-600">
        {state.message}
      </p>
    </form>
  );
}
