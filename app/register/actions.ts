"use server";

import { AccountError, checkName, checkPassword, register } from "@/lib/accounts";
import { allow, visitor } from "@/lib/limits";
import { createTask, isHuman } from "@/lib/robot";
import { startSession } from "@/lib/session";

export type RegisterState = { ok: boolean; message: string; name: string };

/** Задача для проверки «Я не робот». */
export async function getRobotTask(): Promise<string> {
  return createTask();
}

export async function registerAction(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const name = String(formData.get("name") ?? "").trim().normalize("NFC").slice(0, 60);
  const password = String(formData.get("password") ?? "");
  const back = (message: string) => ({ ok: false, message, name });

  const problem = checkName(name) ?? checkPassword(password);
  if (problem) return back(problem);

  try {
    if (!(await isHuman(String(formData.get("robot") ?? "")))) {
      return back("Отметь «Я не робот» ещё раз.");
    }
    if (!(await allow(`register:${await visitor()}`, 30, 86_400))) {
      return back("С этого адреса сегодня слишком много регистраций. Попробуй завтра.");
    }
    await startSession(await register(name, password));
  } catch (err) {
    if (err instanceof AccountError) return back(err.message);
    console.error("register failed", err);
    return back("Не получилось создать аккаунт. Попробуй чуть позже.");
  }
  return { ok: true, message: "", name };
}
