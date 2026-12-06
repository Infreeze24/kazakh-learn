// Вход по одному паролю. Только для сервера.
import { createHash, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "kl_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 90; // 90 дней в секундах

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

// Сравнение без утечки времени: нельзя угадать пароль по скорости ответа.
function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b));
}

/** Значение cookie для вошедшего пользователя. Без пароля его не подделать. */
export function sessionToken(): string | null {
  const password = process.env.SITE_PASSWORD;
  if (!password) return null;
  return sha256(`kazakh-learn-session:${password}`).toString("hex");
}

export function isPasswordCorrect(input: string): boolean {
  const password = process.env.SITE_PASSWORD;
  if (!password) return false;
  return safeEqual(input, password);
}

export function isSessionValid(cookieValue: string | undefined): boolean {
  const token = sessionToken();
  if (!token || !cookieValue) return false;
  return safeEqual(cookieValue, token);
}
