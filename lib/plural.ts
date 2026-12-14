/** Русское окончание по числу: plural(3, "слово", "слова", "слов") → «слова». */
export function plural(n: number, one: string, few: string, many: string): string {
  const last = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  if (!teen && last === 1) return one;
  return !teen && last >= 2 && last <= 4 ? few : many;
}

/** «завтра», «через 3 дня». */
export const inDays = (n: number) =>
  n <= 1 ? "завтра" : `через ${n} ${plural(n, "день", "дня", "дней")}`;
