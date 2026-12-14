"use server";

import { refresh } from "next/cache";
import {
  AccountError,
  becomeOwner,
  changePassword,
  checkPassword,
  deleteAccount,
  saveGeminiKey,
} from "@/lib/accounts";
import { GeminiError, isKeyValid } from "@/lib/gemini";
import { allow } from "@/lib/limits";
import { endSession, requireUser, startSession, type User } from "@/lib/session";
import { confirmSetup, startSetup, turnOff, type Setup } from "@/lib/two-step";

export type FormState = { ok: boolean; message: string };

/** Общее для всех форм: вход, защита от перебора, понятные ошибки. */
async function run(what: string, task: (user: User) => Promise<string>): Promise<FormState> {
  const user = await requireUser();
  try {
    if (!(await allow(`${what}:${user.id}`, 10, 60 * 60))) {
      return { ok: false, message: "Слишком много попыток. Подожди час." };
    }
    return { ok: true, message: await task(user) };
  } catch (err) {
    if (err instanceof AccountError || err instanceof GeminiError) {
      return { ok: false, message: err.message };
    }
    console.error(`${what} failed`, err);
    return { ok: false, message: "Не получилось. Попробуй ещё раз." };
  }
}

const field = (data: FormData, name: string) => String(data.get(name) ?? "").slice(0, 300);

export async function saveKeyAction(_prev: FormState, data: FormData): Promise<FormState> {
  const key = field(data, "key").trim();
  const state = await run("gemini-key", async (user) => {
    if (!/^[\w.-]{20,200}$/.test(key)) throw new AccountError("Это не похоже на ключ Gemini.");
    if (!(await isKeyValid(key))) throw new AccountError("Gemini не принял этот ключ. Проверь, что он скопирован целиком.");
    await saveGeminiKey(user.id, key);
    return "Ключ сохранён.";
  });
  if (state.ok) refresh();
  return state;
}

export async function removeKeyAction(): Promise<void> {
  const user = await requireUser();
  await saveGeminiKey(user.id, null);
  refresh();
}

export async function changePasswordAction(_prev: FormState, data: FormData): Promise<FormState> {
  const next = field(data, "next");
  return run("password", async (user) => {
    const problem = checkPassword(next);
    if (problem) throw new AccountError(problem);
    await startSession(await changePassword(user.id, field(data, "current"), next));
    return "Пароль изменён. На других устройствах нужно войти заново.";
  });
}

export type SetupState = FormState & { setup?: Setup };
export type ConfirmState = FormState & { codes?: string[] };

export async function startSecondStepAction(_prev: SetupState, data: FormData): Promise<SetupState> {
  let setup: Setup | undefined;
  const state = await run("second-start", async (user) => {
    setup = await startSetup(user.id, user.name, field(data, "password"));
    return "";
  });
  return { ...state, setup };
}

export async function confirmSecondStepAction(_prev: ConfirmState, data: FormData): Promise<ConfirmState> {
  let codes: string[] | undefined;
  const state = await run("second-confirm", async (user) => {
    const done = await confirmSetup(user.id, field(data, "code"));
    codes = done.codes;
    await startSession(done.session);
    return "Второй шаг включён.";
  });
  return { ...state, codes };
}

export async function turnOffSecondStepAction(_prev: FormState, data: FormData): Promise<FormState> {
  const state = await run("second-off", async (user) => {
    await turnOff(user.id, field(data, "password"), field(data, "code"));
    return "Второй шаг выключен.";
  });
  if (state.ok) refresh();
  return state;
}

export async function becomeOwnerAction(_prev: FormState, data: FormData): Promise<FormState> {
  const state = await run("owner", async (user) => {
    await becomeOwner(user.id, field(data, "sitePassword"));
    return "Готово: старые тексты и слова теперь в твоём аккаунте.";
  });
  if (state.ok) refresh();
  return state;
}

export async function deleteAccountAction(_prev: FormState, data: FormData): Promise<FormState> {
  return run("delete", async (user) => {
    await deleteAccount(user.id, field(data, "password"));
    await endSession();
    return "Аккаунт удалён.";
  });
}
