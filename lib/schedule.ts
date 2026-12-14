// Когда повторять слово. Чистые расчёты: без базы и без часов внутри.

/** Через сколько дней вернётся слово после верных ответов подряд. */
const STEPS = [3, 7, 14, 30, 60];
const DAY = 86_400_000;
/** День меняется в полночь по Астане (UTC+5), где бы ни стоял сервер. */
const ZONE = 5 * 3_600_000;

/** Ошибся — слово вернётся завтра, ответил верно — через более долгий срок. */
export function nextInterval(current: number, correct: boolean): number {
  if (!correct) return 1;
  return STEPS.find((step) => step > current) ?? STEPS[STEPS.length - 1];
}

/** Начало дня, к которому относится момент now. */
export function dayStart(now: number): number {
  return Math.floor((now + ZONE) / DAY) * DAY - ZONE;
}

/** Слово возвращается утром нужного дня, а не ровно через 24 часа. */
export const dueAfter = (now: number, days: number) => dayStart(now) + days * DAY;

/** Через сколько календарных дней наступит момент due. */
export const daysUntil = (now: number, due: number) =>
  Math.max(0, Math.round((dayStart(due) - dayStart(now)) / DAY));
