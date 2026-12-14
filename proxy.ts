// «Охранник»: выполняется перед каждой страницей.
// Нет входа — отправляем на /login, а с главной — на рассказ о сайте (/welcome).
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/auth";

const OPEN_PAGES = ["/welcome", "/privacy", "/login", "/register"];

export function proxy(request: NextRequest) {
  const loggedIn = readSession(request.cookies.get(SESSION_COOKIE)?.value) !== null;
  const { pathname } = request.nextUrl;
  const open = OPEN_PAGES.includes(pathname);

  // Здесь проверяется только подпись cookie. Что аккаунт ещё существует,
  // проверяет requireUser() на самой странице.
  if (!loggedIn && !open) {
    return NextResponse.redirect(new URL(pathname === "/" ? "/welcome" : "/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Всё, кроме служебных файлов Next.js, иконок и «будильника» для базы
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|robots.txt|sitemap.xml|api/keep-alive$).*)"],
};
