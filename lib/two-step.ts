// Второй шаг входа: код из приложения (таблица two_factor). Только для сервера.
import { AccountError, bumpSession, isPasswordOf } from "./accounts";
import type { Session } from "./auth";
import { allow } from "./limits";
import { qrPath } from "./qr";
import { decrypt, encrypt, sign } from "./secrets";
import { getSupabase } from "./supabase";
import { createRecoveryCode, createSecret, matchingStep, setupLink } from "./totp";

const DOWN = "База данных не отвечает. Попробуй чуть позже.";
const RECOVERY_CODES = 8;

export type Setup = { secret: string; link: string; qr: { size: number; path: string } };
type Row = { secret: string; confirmed: boolean; recovery: string[] };

function table() {
  const supabase = getSupabase();
  if (!supabase) throw new AccountError(DOWN);
  return supabase.from("two_factor");
}

async function getRow(userId: string): Promise<Row | null> {
  const { data, error } = await table()
    .select("secret, confirmed, recovery")
    .eq("user_id", userId)
    .maybeSingle();
  // Таблицы ещё нет — значит, второй шаг ни у кого не включён
  if (error?.code === "PGRST205" || error?.code === "42P01") return null;
  if (error) throw new AccountError(DOWN); // ошибка — не повод пустить без кода
  return data;
}

/** null — второй шаг выключен, иначе число оставшихся запасных кодов. */
export async function recoveryLeft(userId: string): Promise<number | null> {
  const row = await getRow(userId);
  return row?.confirmed ? row.recovery.length : null;
}

const hashOf = (userId: string, code: string) => sign("recovery", `${userId}:${code}`);

/** Подбирать код нельзя: 10 попыток за 15 минут. */
async function limitTries(userId: string): Promise<void> {
  if (!(await allow(`second:${userId}`, 10, 15 * 60))) {
    throw new AccountError("Слишком много попыток. Подожди 15 минут.");
  }
}

async function checkCode(userId: string, row: Row, typed: string): Promise<boolean> {
  const code = typed.toUpperCase().replace(/[\s-]/g, "");
  if (/^\d{6}$/.test(code)) {
    const secret = decrypt(row.secret, "totp");
    if (!secret) throw new AccountError("Коды из приложения сейчас не работают. Напиши хозяину сайта.");
    const step = matchingStep(secret, code, Date.now());
    if (step === null) return false;
    // Один код — один вход: записываем отрезок, только если он новее прошлого
    const { data, error } = await table()
      .update({ last_step: step })
      .eq("user_id", userId)
      .lt("last_step", step)
      .select("user_id");
    if (error) throw new AccountError(DOWN);
    return data.length === 1;
  }
  const hash = hashOf(userId, code);
  if (!row.confirmed || !row.recovery.includes(hash)) return false;
  // Запасной код сгорает после использования
  const { data, error } = await table()
    .update({ recovery: row.recovery.filter((h) => h !== hash) })
    .eq("user_id", userId)
    .contains("recovery", [hash])
    .select("user_id");
  if (error) throw new AccountError(DOWN);
  return data.length === 1;
}

/** Проверка кода при входе и отключении. Не подошёл — ошибка. */
export async function passSecondStep(userId: string, typed: string): Promise<void> {
  await limitTries(userId);
  const row = await getRow(userId);
  if (row?.confirmed && !(await checkCode(userId, row, typed))) {
    throw new AccountError("Код не подошёл. Дождись нового и попробуй ещё раз.");
  }
}

/** Начало настройки: секрет и QR-код. Пока код не введён, вход не меняется. */
export async function startSetup(userId: string, name: string, password: string): Promise<Setup> {
  if (!(await isPasswordOf(userId, password))) throw new AccountError("Пароль неверный.");
  if ((await getRow(userId))?.confirmed) throw new AccountError("Второй шаг уже включён.");
  const secret = createSecret();
  const { error } = await table().upsert({
    user_id: userId,
    secret: encrypt(secret, "totp"),
    confirmed: false,
    last_step: 0,
    recovery: [],
  });
  if (error) {
    console.error("startSetup failed", error.code);
    throw new AccountError(DOWN);
  }
  const link = setupLink(secret, name);
  return { secret, link, qr: qrPath(link) };
}

/** Код подошёл — включаем. Входы на других устройствах перестают работать. */
export async function confirmSetup(
  userId: string,
  code: string,
): Promise<{ codes: string[]; session: Session }> {
  await limitTries(userId);
  const row = await getRow(userId);
  if (!row || row.confirmed) throw new AccountError("Начни настройку заново.");
  if (!(await checkCode(userId, row, code))) {
    throw new AccountError("Код не подошёл. Проверь, что время на телефоне ставится автоматически.");
  }
  const codes = Array.from({ length: RECOVERY_CODES }, createRecoveryCode);
  const { error } = await table()
    .update({ confirmed: true, recovery: codes.map((c) => hashOf(userId, c.replace("-", ""))) })
    .eq("user_id", userId);
  if (error) throw new AccountError(DOWN);
  return { codes, session: await bumpSession(userId) };
}

export async function turnOff(userId: string, password: string, code: string): Promise<void> {
  if (!(await isPasswordOf(userId, password))) throw new AccountError("Пароль неверный.");
  await passSecondStep(userId, code);
  const { error } = await table().delete().eq("user_id", userId);
  if (error) throw new AccountError(DOWN);
}
