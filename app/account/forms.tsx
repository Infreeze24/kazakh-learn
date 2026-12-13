"use client";

import { useActionState, useEffect } from "react";
import { logOutHere, openFresh } from "@/components/log-out";
import { PasswordField } from "@/components/password-field";
import {
  becomeOwnerAction,
  changePasswordAction,
  deleteAccountAction,
  removeKeyAction,
  saveKeyAction,
  type FormState,
} from "./actions";

const START: FormState = { ok: false, message: "" };

function Message({ state }: { state: FormState }) {
  return (
    <p aria-live="polite" className={`min-h-5 text-sm ${state.ok ? "text-ok-ink" : "text-danger"}`}>
      {state.message}
    </p>
  );
}

export function GeminiKeyForm({ hasOwnKey }: { hasOwnKey: boolean }) {
  const [state, action, pending] = useActionState(saveKeyAction, START);
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-3">
        <PasswordField
          name="key"
          label={hasOwnKey ? "Заменить ключ" : "Мой ключ Gemini"}
          autoComplete="off"
        />
        <button disabled={pending} className="btn self-start">
          {pending ? "Проверяю ключ…" : "Сохранить ключ"}
        </button>
        <Message state={state} />
      </form>
      {hasOwnKey && (
        <form action={removeKeyAction}>
          <button className="text-sm text-danger underline">Удалить мой ключ</button>
        </form>
      )}
    </div>
  );
}

export function OwnerForm() {
  const [state, action, pending] = useActionState(becomeOwnerAction, START);
  return (
    <form action={action} className="flex flex-col gap-3">
      <PasswordField name="sitePassword" label="Старый пароль сайта" autoComplete="off" />
      <button disabled={pending} className="btn self-start">
        {pending ? "Переношу…" : "Забрать старые тексты и слова"}
      </button>
      <Message state={state} />
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, START);
  return (
    <form action={action} className="flex flex-col gap-3">
      <PasswordField name="current" label="Текущий пароль" autoComplete="current-password" />
      <PasswordField name="next" label="Новый пароль" autoComplete="new-password" hint="Не короче 8 знаков." />
      <button disabled={pending} className="btn self-start">
        {pending ? "Меняю…" : "Сменить пароль"}
      </button>
      <Message state={state} />
    </form>
  );
}

export function LogoutButton() {
  return (
    <button type="button" onClick={logOutHere} className="choice self-start">
      Выйти из аккаунта
    </button>
  );
}

export function DeleteForm() {
  const [state, action, pending] = useActionState(deleteAccountAction, START);
  useEffect(() => {
    if (state.ok) openFresh("/login");
  }, [state.ok]);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!confirm("Удалить аккаунт, все тексты, слова и ответы? Это нельзя отменить.")) {
          event.preventDefault();
        }
      }}
      className="flex flex-col gap-3"
    >
      <PasswordField name="password" label="Пароль от аккаунта" autoComplete="current-password" />
      <button disabled={pending || state.ok} className="self-start text-sm text-danger underline">
        {pending ? "Удаляю…" : "Удалить аккаунт навсегда"}
      </button>
      <Message state={state} />
    </form>
  );
}
