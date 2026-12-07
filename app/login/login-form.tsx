"use client";

import { useActionState, useState } from "react";
import { login, type LoginState } from "./actions";

const initialState: LoginState = { message: "" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [visible, setVisible] = useState(false); // показывать ли пароль буквами
  const [capsLock, setCapsLock] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="password" className="text-sm font-medium text-ink">
        Пароль
      </label>
      <input
        id="password"
        name="password"
        type={visible ? "text" : "password"}
        required
        autoFocus
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        // Браузер сам сообщает, включён ли Caps Lock
        onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
        className="field"
      />

      <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          checked={visible}
          onChange={(e) => setVisible(e.target.checked)}
          className="h-4 w-4 accent-(--accent)"
        />
        Показать пароль
      </label>

      {capsLock && (
        <p className="note border-warn-line bg-warn-bg text-warn-ink">
          Включён Caps Lock: буквы вводятся заглавными.
        </p>
      )}

      <button
        disabled={pending}
        className="btn"
      >
        {pending ? "Проверяю…" : "Войти"}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-danger">
        {state.message}
      </p>
      <p className="text-xs text-muted">
        Важны заглавные буквы, раскладка (русская или английская) и знаки
        «-» и «_».
      </p>
    </form>
  );
}
