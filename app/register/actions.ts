"use server";

import { AccountError, checkName, checkPassword, register } from "@/lib/accounts";
import { allow, visitor } from "@/lib/limits";
import { createTask, isHuman } from "@/lib/robot";
import { startSession } from "@/lib/session";

export type RegisterState = { ok: boolean; message: string; email: string; name: string };

/** Задача для проверки «Я не робот». */
export async function getRobotTask(): Promise<string> {
  return createTask();
}

export async function registerAction(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const name = String(formData.get("name") ?? "").trim().normalize("NFC").slice(0, 60);
  const password = String(formData.get("password") ?? "");
  const back = (message: string) => ({ ok: false, message, email, name });

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return back("Проверь адрес почты.");
  const problem = checkName(name) ?? checkPassword(password);
  if (problem) return back(problem);

  try {
    if (!(await isHuman(String(formData.get("robot") ?? "")))) {
      return back("Отметь «Я не робот» ещё раз.");
    }
    if (!(await allow(`register:${await visitor()}`, 8, 86_400))) {
      return back("С этого адреса сегодня слишком много регистраций. Попробуй завтра.");
    }
    await startSession(await register(email, name, password));
  } catch (err) {
    if (err instanceof AccountError) return back(err.message);
    console.error("register failed", err);
    return back("Не получилось создать аккаунт. Попробуй чуть позже.");
  }
  return { ok: true, message: "", email, name };
}
