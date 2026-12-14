// «Охранник»: выполняется перед каждой страницей.
// Нет входа — отправляем на /login.
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/auth";

const OPEN_PAGES = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const loggedIn = readSession(request.cookies.get(SESSION_COOKIE)?.value) !== null;
  const open = OPEN_PAGES.includes(request.nextUrl.pathname);

  // Здесь проверяется только подпись cookie. Что аккаунт ещё существует,
  // проверяет requireUser() на самой странице.
  if (!loggedIn && !open) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Всё, кроме служебных файлов Next.js, иконок и «будильника» для базы
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|api/keep-alive$).*)"],
};
