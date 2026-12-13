"use server";

import { AccountError, signIn } from "@/lib/accounts";
import { allow, visitor } from "@/lib/limits";
import { sign } from "@/lib/secrets";
import { endSession, startSession } from "@/lib/session";

export type LoginState = { ok: boolean; message: string; login: string };

const QUARTER = 15 * 60;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const name = String(formData.get("login") ?? "").trim().slice(0, 200);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const back = (message: string) => ({ ok: false, message, login: name });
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
    await startSession(session);
  } catch (err) {
    if (err instanceof AccountError) return back(err.message);
    console.error("login failed", err);
    return back("Вход сейчас не работает. Попробуй чуть позже.");
  }
  return { ok: true, message: "", login: name };
}

export async function logout(): Promise<void> {
  await endSession();
}
