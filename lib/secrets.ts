// Подписи и шифрование. Только для сервера.
// Отдельный ключ для каждой задачи получаем из SUPABASE_SECRET_KEY, поэтому новых
// секретов заводить не нужно. Если сменить тот ключ, всем придётся войти заново
// и ещё раз вписать свои ключи Gemini, а второй шаг входа перестанет принимать коды
// (тогда удали строки таблицы two_factor в Supabase).
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

type Purpose = "session" | "robot" | "gemini-key" | "ip" | "second-step" | "totp" | "recovery";

function keyFor(purpose: Purpose): Buffer {
  const master = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!master) throw new Error("Нет SUPABASE_SECRET_KEY");
  return Buffer.from(hkdfSync("sha256", master, "kazakh-learn", purpose, 32));
}

export function sign(purpose: Purpose, value: string): string {
  return createHmac("sha256", keyFor(purpose)).update(value).digest("base64url");
}

/** Сравнение без утечки времени: нельзя угадать секрет по скорости ответа. */
export function safeEqual(a: string, b: string): boolean {
  const hash = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function encrypt(text: string, purpose: Purpose = "gemini-key"): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(purpose), iv);
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

/** null — расшифровать нельзя (сменился главный ключ или запись испорчена). */
export function decrypt(value: string, purpose: Purpose = "gemini-key"): string | null {
  try {
    const data = Buffer.from(value, "base64");
    const decipher = createDecipheriv("aes-256-gcm", keyFor(purpose), data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
