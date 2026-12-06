"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  isPasswordCorrect,
  sessionToken,
} from "@/lib/auth";

export type LoginState = { message: string };

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const token = sessionToken();
  if (!token) {
    return { message: "На сервере не задан SITE_PASSWORD (.env.local)." };
  }

  const password = String(formData.get("password") ?? "");
  if (!isPasswordCorrect(password)) {
    // Пауза мешает быстро перебирать пароли
    await new Promise((resolve) => setTimeout(resolve, 700));
    return { message: "Неверный пароль." };
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true, // скрипты в браузере не видят cookie
    secure: process.env.NODE_ENV === "production", // только по HTTPS
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
  redirect("/");
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/login");
}
