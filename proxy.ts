// «Охранник»: выполняется перед каждой страницей.
// Нет входа — отправляем на /login.
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, isSessionValid } from "@/lib/auth";

export function proxy(request: NextRequest) {
  const loggedIn = isSessionValid(request.cookies.get(SESSION_COOKIE)?.value);
  const onLoginPage = request.nextUrl.pathname === "/login";

  if (!loggedIn && !onLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (loggedIn && onLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Всё, кроме служебных файлов Next.js, иконки и «будильника» для базы
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/keep-alive$).*)"],
};
