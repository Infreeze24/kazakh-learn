// Кто сейчас на сайте. Только для сервера.
// proxy.ts проверяет лишь подпись cookie, а здесь сверяемся с базой:
// аккаунт мог быть удалён, а пароль — изменён.
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SECOND_COOKIE,
  SECOND_MAX_AGE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSession,
  readSession,
  type Session,
} from "./auth";
import { decrypt } from "./secrets";
import { getSupabase } from "./supabase";

export type User = {
  id: string;
  name: string;
  isOwner: boolean;
  hasOwnKey: boolean;
  /** Каким ключом Gemini пользоваться. Никогда не передавай его в браузер. */
  geminiKey: string | null;
};

/** cache: за один запрос к серверу профиль читаем из базы один раз. */
export const getUser = cache(async (): Promise<User | null> => {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  await io(); // дальше сверяем срок входа с часами — этого нельзя делать заранее
  const session = readSession(cookie);
  if (!session) return null;
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, is_owner, gemini_key, session_version")
    .eq("id", session.userId)
    .maybeSingle();
  if (error) throw new Error(`Профиль не загрузился: ${error.code}`);
  if (!data || data.session_version !== session.version) return null;

  const ownKey = data.gemini_key ? decrypt(data.gemini_key) : null;
  return {
    id: data.id,
    name: data.name,
    isOwner: data.is_owner,
    hasOwnKey: ownKey !== null,
    // Ключ из настроек сервера — только для хозяина сайта
    geminiKey: ownKey ?? (data.is_owner ? process.env.GEMINI_API_KEY || null : null),
  };
});

/** Пользователь или переход на страницу входа. */
export async function requireUser(): Promise<User> {
  return (await getUser()) ?? redirect("/login");
}

const COOKIE = {
  httpOnly: true, // скрипты в браузере не видят cookie
  secure: process.env.NODE_ENV === "production", // только по HTTPS
  sameSite: "lax",
  path: "/",
} as const;

export async function startSession(session: Session): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, createSession(session), { ...COOKIE, maxAge: SESSION_MAX_AGE });
  jar.delete(SECOND_COOKIE);
}

/** Пароль подошёл, но нужен код: запоминаем на 5 минут, кто входит. */
export async function waitForCode(session: Session): Promise<void> {
  (await cookies()).set(SECOND_COOKIE, createSession(session, "second-step"), {
    ...COOKIE,
    maxAge: SECOND_MAX_AGE,
  });
}

export async function whoWaitsForCode(): Promise<Session | null> {
  return readSession((await cookies()).get(SECOND_COOKIE)?.value, "second-step");
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
