/** Поле для кода из приложения. Подходит и запасной код, поэтому буквы не запрещаем. */
export function CodeField({ label, hint, autoFocus }: { label: string; hint?: string; autoFocus?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
      {label}
      <input
        name="code"
        required
        maxLength={20}
        autoFocus={autoFocus}
        autoComplete="one-time-code"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        placeholder="123 456"
        className="field max-w-48 font-normal tracking-widest"
      />
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}
