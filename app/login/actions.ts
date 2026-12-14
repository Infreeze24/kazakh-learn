"use server";

import { AccountError, signIn } from "@/lib/accounts";
import { allow, visitor } from "@/lib/limits";
import { sign } from "@/lib/secrets";
import { endSession, startSession, waitForCode, whoWaitsForCode } from "@/lib/session";
import { passSecondStep, recoveryLeft } from "@/lib/two-step";

/** needCode — пароль подошёл, остался код из приложения. */
export type LoginState = { ok: boolean; needCode: boolean; message: string; login: string };
export type CodeState = { ok: boolean; message: string };

const QUARTER = 15 * 60;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const name = String(formData.get("login") ?? "").trim().slice(0, 200);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const back = (message: string) => ({ ok: false, needCode: false, message, login: name });
  if (!name || !password) return back("Впиши имя и пароль.");

  try {
    // Ограничение и на посетителя, и на аккаунт: мешает перебирать пароли
    const account = sign("ip", name.toLowerCase()).slice(0, 22);
    const allowed =
      (await allow(`login:${await visitor()}`, 30, QUARTER)) &&
      (await allow(`login-name:${account}`, 15, QUARTER));
    if (!allowed) return back("Слишком много попыток. Подожди 15 минут.");

    const session = await signIn(name, password);
    if (!session) return back("Имя или пароль не подходят.");
    if ((await recoveryLeft(session.userId)) !== null) {
      await waitForCode(session);
      return { ok: false, needCode: true, message: "", login: name };
    }
    await startSession(session);
  } catch (err) {
    if (err instanceof AccountError) return back(err.message);
    console.error("login failed", err);
    return back("Вход сейчас не работает. Попробуй чуть позже.");
  }
  return { ok: true, needCode: false, message: "", login: name };
}

/** Второй шаг: код из приложения или запасной код. */
export async function enterCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const code = String(formData.get("code") ?? "").slice(0, 40);
  try {
    const session = await whoWaitsForCode();
    if (!session) return { ok: false, message: "Прошло больше 5 минут. Начни вход заново." };
    await passSecondStep(session.userId, code);
    await startSession(session);
    return { ok: true, message: "" };
  } catch (err) {
    if (err instanceof AccountError) return { ok: false, message: err.message };
    console.error("enterCode failed", err);
    return { ok: false, message: "Вход сейчас не работает. Попробуй чуть позже." };
  }
}

export async function logout(): Promise<void> {
  await endSession();
}
