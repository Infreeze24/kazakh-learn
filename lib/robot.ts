// Проверка «Я не робот» без чужих сервисов. Сервер даёт задачу, браузер подбирает
// к ней число — на это уходит около секунды. Человеку незаметно, а программе,
// которая создаёт тысячи аккаунтов, дорого. Только для сервера.
import { createHash, randomBytes } from "node:crypto";
import { allow } from "./limits";
import { ROBOT_BITS } from "./robot-task";
import { safeEqual, sign } from "./secrets";

const LIFETIME = 10 * 60; // задача годится 10 минут

export function createTask(): string {
  const body = `${Math.floor(Date.now() / 1000)}.${randomBytes(12).toString("hex")}`;
  return `${body}.${sign("robot", body)}`;
}

/** answer — «задача:число». Каждая задача принимается один раз. */
export async function isHuman(answer: string): Promise<boolean> {
  if (answer.length > 200) return false;
  const [task = "", number] = answer.split(":");
  const [time, nonce, signature] = task.split(".");
  if (!number || !signature || !safeEqual(signature, sign("robot", `${time}.${nonce}`))) return false;
  if (Date.now() / 1000 - Number(time) > LIFETIME) return false;
  const head = createHash("sha256").update(answer).digest().readUInt32BE(0);
  if (head >>> (32 - ROBOT_BITS) !== 0) return false;
  return allow(`robot:${nonce}`, 1, LIFETIME);
}
