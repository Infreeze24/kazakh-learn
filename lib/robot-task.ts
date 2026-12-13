// Решение задачи «Я не робот» в браузере (проверяет её lib/robot.ts).
import { sha256Head } from "./sha256";

/** Сколько первых битов хеша должны быть нулями. +1 — вдвое дольше. */
export const ROBOT_BITS = 17;

/** Подбирает число небольшими порциями, чтобы страница не замирала. */
export async function solveTask(task: string): Promise<string> {
  for (let n = 0; ; ) {
    const until = performance.now() + 12;
    while (performance.now() < until) {
      for (let i = 0; i < 200; i++, n++) {
        const answer = `${task}:${n}`;
        if (sha256Head(answer) >>> (32 - ROBOT_BITS) === 0) return answer;
      }
    }
    await new Promise((resolve) => setTimeout(resolve));
  }
}
