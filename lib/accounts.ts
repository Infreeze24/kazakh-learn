// Регистрация, вход и настройки аккаунта. Только для сервера.
// Почту и пароли хранит Supabase Auth (пароль — только в виде хеша).
import { createClient } from "@supabase/supabase-js";
import type { Session } from "./auth";
import { allow } from "./limits";
import { encrypt, safeEqual } from "./secrets";
import { getSupabase } from "./supabase";

/** Ошибка с текстом, который можно показать пользователю. */
export class AccountError extends Error {}

const DOWN = "База данных не отвечает. Попробуй чуть позже.";
const MAX_ACCOUNTS_PER_DAY = 40; // на весь сайт: защита бесплатной базы

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new AccountError(DOWN);
  return supabase;
}

/**
 * Отдельное подключение для проверки пароля. После входа клиент Supabase работает
 * от имени вошедшего, поэтому общий клиент для этого использовать нельзя.
 */
function authClient() {
  const url = new URL(process.env.SUPABASE_URL!.trim()).origin;
  return createClient(url, process.env.SUPABASE_SECRET_KEY!.trim(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const nameKey = (name: string) => name.normalize("NFC").toLowerCase();

export function checkName(name: string): string | null {
  if (name.length < 3 || name.length > 20) return "Имя — от 3 до 20 знаков.";
  if (!/^[\p{L}\p{N}_-]+$/u.test(name)) return "В имени можно только буквы, цифры, «-» и «_», без пробелов.";
  return null;
}

export function checkPassword(password: string): string | null {
  if (password.length < 8) return "Пароль — не короче 8 знаков.";
  // Supabase учитывает только первые 72 байта пароля
  if (new TextEncoder().encode(password).length > 72) return "Пароль слишком длинный.";
  return null;
}

export async function register(email: string, name: string, password: string): Promise<Session> {
  const { data: taken, error: nameError } = await db()
    .from("profiles")
    .select("id")
    .eq("name_key", nameKey(name))
    .maybeSingle();
  if (nameError) throw new AccountError(DOWN);
  if (taken) throw new AccountError("Это имя уже занято. Выбери другое.");

  if (!(await allow("register:all", MAX_ACCOUNTS_PER_DAY, 86_400))) {
    throw new AccountError("Сегодня слишком много регистраций. Попробуй завтра.");
  }

  const { data, error } = await db().auth.admin.createUser({
    email,
    password,
    // Писем бесплатный Supabase посторонним не шлёт, поэтому почту не подтверждаем
    email_confirm: true,
  });
  if (error || !data.user) {
    if (error?.code === "email_exists") {
      throw new AccountError("На эту почту аккаунт уже есть. Попробуй войти.");
    }
    if (error?.code === "weak_password") throw new AccountError("Пароль слишком простой. Придумай другой.");
    if (error?.code === "email_address_invalid" || error?.code === "validation_failed") {
      throw new AccountError("Проверь адрес почты.");
    }
    console.error("createUser failed", error?.code);
    throw new AccountError("Не получилось создать аккаунт. Попробуй чуть позже.");
  }

  const { error: profileError } = await db()
    .from("profiles")
    .insert({ id: data.user.id, name, name_key: nameKey(name) });
  if (profileError) {
    await db().auth.admin.deleteUser(data.user.id); // не оставляем половину аккаунта
    // 23505 — имя заняли за последнюю секунду
    throw new AccountError(
      profileError.code === "23505" ? "Это имя уже занято. Выбери другое." : DOWN,
    );
  }
  return { userId: data.user.id, version: 1 };
}

/** login — имя или почта. null — имя или пароль не подошли. */
export async function signIn(login: string, password: string): Promise<Session | null> {
  let email = login;
  if (!login.includes("@")) {
    const { data: profile, error } = await db()
      .from("profiles")
      .select("id")
      .eq("name_key", nameKey(login))
      .maybeSingle();
    if (error) throw new AccountError(DOWN);
    if (!profile) return null;
    const { data } = await db().auth.admin.getUserById(profile.id);
    if (!data.user?.email) return null;
    email = data.user.email;
  }

  const { data, error } = await authClient().auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials") return null;
    console.error("signIn failed", error.code);
    throw new AccountError("Вход сейчас не работает. Попробуй чуть позже.");
  }
  const { data: profile, error: profileError } = await db()
    .from("profiles")
    .select("session_version")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profileError) throw new AccountError(DOWN);
  return profile && { userId: data.user.id, version: profile.session_version };
}

export async function getEmail(userId: string): Promise<string> {
  const { data } = await db().auth.admin.getUserById(userId);
  return data.user?.email ?? "";
}

async function isPasswordOf(userId: string, password: string): Promise<boolean> {
  const email = await getEmail(userId);
  if (!email) return false;
  const { error } = await authClient().auth.signInWithPassword({ email, password });
  if (error && error.code !== "invalid_credentials") {
    throw new AccountError("Не получилось проверить пароль. Попробуй чуть позже.");
  }
  return !error;
}

/** Меняет пароль. Входы на других устройствах перестают работать. */
export async function changePassword(userId: string, current: string, next: string): Promise<Session> {
  if (!(await isPasswordOf(userId, current))) throw new AccountError("Текущий пароль неверный.");
  const { error } = await db().auth.admin.updateUserById(userId, { password: next });
  if (error) {
    throw new AccountError(
      error.code === "weak_password" ? "Пароль слишком простой. Придумай другой." : "Не получилось сменить пароль.",
    );
  }
  const { data: profile } = await db().from("profiles").select("session_version").eq("id", userId).single();
  const version = (profile?.session_version ?? 1) + 1;
  const { error: versionError } = await db()
    .from("profiles")
    .update({ session_version: version })
    .eq("id", userId);
  if (versionError) throw new AccountError("Пароль изменён, но выйти на других устройствах не получилось.");
  return { userId, version };
}

/** Удаляет аккаунт. Тексты, слова и ответы удалятся сами (on delete cascade). */
export async function deleteAccount(userId: string, password: string): Promise<void> {
  if (!(await isPasswordOf(userId, password))) throw new AccountError("Пароль неверный.");
  const { error } = await db().auth.admin.deleteUser(userId);
  if (error) throw new AccountError("Не получилось удалить аккаунт.");
}

export async function saveGeminiKey(userId: string, key: string | null): Promise<void> {
  const { error } = await db()
    .from("profiles")
    .update({ gemini_key: key && encrypt(key) })
    .eq("id", userId);
  if (error) throw new AccountError("Не получилось сохранить ключ.");
}

/** Есть ли у сайта хозяин. Пока нет — в «Аккаунте» видно, как им стать. */
export async function hasOwner(): Promise<boolean> {
  const { data, error } = await db().from("profiles").select("id").eq("is_owner", true).limit(1);
  if (error) throw new AccountError(DOWN);
  return data.length > 0;
}

/**
 * Хозяин сайта подтверждает себя старым общим паролем (SITE_PASSWORD) и забирает
 * тексты и слова, сохранённые до появления аккаунтов.
 */
export async function becomeOwner(userId: string, sitePassword: string): Promise<void> {
  const expected = process.env.SITE_PASSWORD;
  if (!expected || !safeEqual(sitePassword, expected)) throw new AccountError("Старый пароль сайта неверный.");
  // Второго хозяина не пропустит сама база (profiles_one_owner_idx)
  const { error } = await db().from("profiles").update({ is_owner: true }).eq("id", userId);
  if (error) {
    throw new AccountError(error.code === "23505" ? "У сайта уже есть хозяин." : DOWN);
  }
  for (const table of ["texts", "words"]) {
    const { error: moveError } = await db()
      .from(table)
      .update({ user_id: userId })
      .is("user_id", null);
    if (moveError) {
      // Отменяем, чтобы можно было повторить
      await db().from("profiles").update({ is_owner: false }).eq("id", userId);
      throw new AccountError("Не получилось перенести записи. Попробуй ещё раз.");
    }
  }
}
