// Коды из приложения-аутентификатора (стандарт TOTP, RFC 6238). Только для сервера.
// Телефон и сервер знают один секрет и каждые 30 секунд получают из него одни и те же 6 цифр.
import { createHmac, randomBytes } from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; // base32
const PERIOD = 30;

function toBase32(data: Buffer): string {
  let bits = "";
  for (const byte of data) bits += byte.toString(2).padStart(8, "0");
  return (bits.match(/.{5}/g) ?? []).map((b) => ALPHABET[parseInt(b, 2)]).join("");
}

function fromBase32(text: string): Buffer {
  const bits = [...text].map((ch) => ALPHABET.indexOf(ch).toString(2).padStart(5, "0")).join("");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export const createSecret = () => toBase32(randomBytes(20));

/** Случайный запасной код вида ABCDE-FGH23 (50 бит). */
export function createRecoveryCode(): string {
  const code = [...randomBytes(10)].map((b) => ALPHABET[b % 32]).join("");
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

export function codeAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = createHmac("sha1", fromBase32(secret)).update(counter).digest();
  const offset = hash[hash.length - 1] & 15;
  const number = hash.readUInt32BE(offset) & 0x7fffffff;
  return String(number % 1_000_000).padStart(6, "0");
}

/**
 * Номер 30-секундного отрезка, к которому подходит код, или null. Часы телефона
 * могут отличаться, поэтому принимаем и соседние отрезки.
 */
export function matchingStep(secret: string, code: string, now: number): number | null {
  const current = Math.floor(now / 1000 / PERIOD);
  return [current, current - 1, current + 1].find((step) => codeAt(secret, step) === code) ?? null;
}

export const setupLink = (secret: string, name: string) =>
  `otpauth://totp/kazakh-learn:${encodeURIComponent(name)}?secret=${secret}&issuer=kazakh-learn`;
