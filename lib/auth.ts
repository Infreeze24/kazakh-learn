// Cookie вошедшего пользователя. Только для сервера.
// Внутри: id пользователя, номер версии входа, срок и подпись. Подделать нельзя:
// подпись делает сервер своим секретом.
import { safeEqual, sign } from "./secrets";

export const SESSION_COOKIE = "kl_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 90; // 90 дней в секундах

export type Session = { userId: string; version: number };

export function createSession({ userId, version }: Session): string {
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const body = `${userId}.${version}.${expires}`;
  return `${body}.${sign("session", body)}`;
}

/** Проверяет подпись и срок. null — cookie нет, она чужая или устарела. */
export function readSession(cookie: string | undefined): Session | null {
  const [userId, version, expires, signature, extra] = cookie?.split(".") ?? [];
  if (!userId || !version || !expires || !signature || extra !== undefined) return null;
  try {
    if (!safeEqual(signature, sign("session", `${userId}.${version}.${expires}`))) return null;
  } catch {
    return null; // на сервере нет ключа
  }
  if (Number(expires) < Date.now() / 1000) return null;
  return { userId, version: Number(version) };
}
