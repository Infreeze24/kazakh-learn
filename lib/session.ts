// Проверка входа внутри серверных действий (Server Actions).
// proxy.ts уже охраняет страницы, но действия проверяем ещё раз — на всякий случай.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, isSessionValid } from "./auth";

export async function requireSession(): Promise<void> {
  const cookieStore = await cookies();
  if (!isSessionValid(cookieStore.get(SESSION_COOKIE)?.value)) {
    redirect("/login");
  }
}
