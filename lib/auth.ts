// Cookie вошедшего пользователя. Только для сервера.
// Внутри: id пользователя, номер версии входа, срок и подпись. Подделать нельзя:
// подпись делает сервер своим секретом.
import { safeEqual, sign } from "./secrets";

export const SESSION_COOKIE = "kl_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 90; // 90 дней в секундах

/** Пароль уже подошёл, ждём код из приложения. */
export const SECOND_COOKIE = "kl_second";
export const SECOND_MAX_AGE = 5 * 60;

export type Session = { userId: string; version: number };

// Подписи разные, поэтому cookie «ждём код» нельзя выдать за настоящий вход
type Kind = "session" | "second-step";

export function createSession({ userId, version }: Session, kind: Kind = "session"): string {
  const maxAge = kind === "session" ? SESSION_MAX_AGE : SECOND_MAX_AGE;
  const expires = Math.floor(Date.now() / 1000) + maxAge;
  const body = `${userId}.${version}.${expires}`;
  return `${body}.${sign(kind, body)}`;
}

/** Проверяет подпись и срок. null — cookie нет, она чужая или устарела. */
export function readSession(cookie: string | undefined, kind: Kind = "session"): Session | null {
  const [userId, version, expires, signature, extra] = cookie?.split(".") ?? [];
  if (!userId || !version || !expires || !signature || extra !== undefined) return null;
  try {
    if (!safeEqual(signature, sign(kind, `${userId}.${version}.${expires}`))) return null;
  } catch {
    return null; // на сервере нет ключа
  }
  if (Number(expires) < Date.now() / 1000) return null;
  return { userId, version: Number(version) };
}
