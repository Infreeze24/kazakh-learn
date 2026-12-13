import { logout } from "@/app/login/actions";

/**
 * Переход с полной перезагрузкой — при входе и выходе. Next.js помнит открытые
 * страницы, и при обычном переходе следующий вошедший мог бы увидеть чужие слова.
 */
export function openFresh(path: string) {
  window.location.assign(path);
}

export async function logOutHere() {
  await logout();
  openFresh("/login");
}
