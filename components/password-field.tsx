"use client";

import { useId, useState } from "react";

/** Поле пароля: можно показать буквы, предупреждает про Caps Lock. */
export function PasswordField({
  name,
  label,
  hint,
  autoComplete,
}: {
  name: string;
  label: string;
  hint?: string;
  autoComplete: "current-password" | "new-password" | "off";
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="text-xs text-muted underline hover:text-ink"
        >
          {visible ? "скрыть" : "показать"}
        </button>
      </div>
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        required
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
        className="field"
      />
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {capsLock && <p className="text-xs text-warn-ink">Включён Caps Lock: буквы вводятся заглавными.</p>}
    </div>
  );
}
