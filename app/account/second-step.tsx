"use client";

import { useActionState, useState } from "react";
import { CodeField } from "@/components/code-field";
import { PasswordField } from "@/components/password-field";
import { plural } from "@/lib/plural";
import {
  confirmSecondStepAction,
  startSecondStepAction,
  turnOffSecondStepAction,
  type ConfirmState,
  type FormState,
  type SetupState,
} from "./actions";

const START: FormState = { ok: false, message: "" };

const Problem = ({ text }: { text: string }) => (
  <p aria-live="polite" className="min-h-5 text-sm text-danger">
    {text}
  </p>
);

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <p className="note self-start border-ok-line bg-ok-bg text-ok-ink">Второй шаг включён.</p>
      <p className="text-sm text-ink">
        Сохрани запасные коды там, где они не пропадут вместе с телефоном. Каждый пускает на сайт
        один раз. Больше сайт их не покажет, а без телефона и без кодов войти будет нельзя.
      </p>
      <ul className="grid max-w-sm grid-cols-2 gap-2 font-mono text-ink">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn" onClick={onDone}>
          Я сохранил коды
        </button>
        <button
          type="button"
          className="choice"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(codes.join("\n"));
              setCopied(true);
            } catch {} // браузер не разрешил — коды можно выделить вручную
          }}
        >
          {copied ? "Скопировано" : "Скопировать"}
        </button>
      </div>
    </div>
  );
}

function TurnOn({ onCodes }: { onCodes: (codes: string[]) => void }) {
  const [start, startAction, starting] = useActionState<SetupState, FormData>(startSecondStepAction, START);
  const [confirm, confirmAction, confirming] = useActionState<ConfirmState, FormData>(async (prev, data) => {
    const next = await confirmSecondStepAction(prev, data);
    if (next.codes) onCodes(next.codes);
    return next;
  }, START);

  if (!start.setup) {
    return (
      <form action={startAction} className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          Кроме пароля сайт будет спрашивать 6 цифр из приложения на телефоне: Google Authenticator,
          Microsoft Authenticator или похожего. Чужой человек не войдёт, даже если узнает пароль.
        </p>
        <PasswordField name="password" label="Пароль от аккаунта" autoComplete="current-password" />
        <button disabled={starting} className="btn self-start">
          {starting ? "Готовлю…" : "Включить"}
        </button>
        <Problem text={start.message} />
      </form>
    );
  }

  const { secret, link, qr } = start.setup;
  return (
    <form action={confirmAction} className="flex flex-col gap-4">
      <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm text-ink">
        <li>Установи на телефон приложение-аутентификатор, например Google Authenticator.</li>
        <li>
          Нажми в нём «+» и отсканируй код:
          {/* Белое поле вокруг нужно камере, поэтому цвета одинаковые во всех темах */}
          <svg
            viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`}
            className="mt-2 w-52 rounded-md bg-[#fff]"
            shapeRendering="crispEdges"
            role="img"
            aria-label="QR-код для приложения"
          >
            <path d={qr.path} fill="#000" />
          </svg>
        </li>
        <li>
          Сайт открыт на телефоне?{" "}
          <a href={link} className="underline">
            Открой приложение по ссылке
          </a>{" "}
          или впиши ключ вручную:{" "}
          <span className="select-all break-all font-mono">{secret.match(/.{4}/g)?.join(" ")}</span>
        </li>
      </ol>
      <CodeField label="Код, который показывает приложение" />
      <button disabled={confirming} className="btn self-start">
        {confirming ? "Проверяю…" : "Проверить код"}
      </button>
      <Problem text={confirm.message} />
    </form>
  );
}

function TurnOff({ left }: { left: number }) {
  const [state, action, pending] = useActionState(turnOffSecondStepAction, START);
  return (
    <div className="flex flex-col gap-3">
      <p className="note self-start border-ok-line bg-ok-bg text-ok-ink">
        Включён. {plural(left, "Остался", "Осталось", "Осталось")} {left}{" "}
        {plural(left, "запасной код", "запасных кода", "запасных кодов")}.
      </p>
      <details>
        <summary className="cursor-pointer text-sm text-muted underline">
          Выключить или получить новые запасные коды
        </summary>
        <form action={action} className="mt-3 flex flex-col gap-3">
          <p className="text-sm text-muted">
            Чтобы получить новые коды или сменить телефон, выключи второй шаг и включи снова.
          </p>
          <PasswordField name="password" label="Пароль от аккаунта" autoComplete="current-password" />
          <CodeField label="Код из приложения или запасной" />
          <button disabled={pending} className="self-start text-sm text-danger underline">
            {pending ? "Выключаю…" : "Выключить второй шаг"}
          </button>
          <Problem text={state.ok ? "" : state.message} />
        </form>
      </details>
    </div>
  );
}

/** left — сколько осталось запасных кодов, null — второй шаг выключен. */
export function SecondStep({ left }: { left: number | null }) {
  // Коды держим здесь: после включения страница обновится, а показать их нужно
  const [codes, setCodes] = useState<string[] | null>(null);
  if (codes) return <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />;
  return left === null ? <TurnOn onCodes={setCodes} /> : <TurnOff left={left} />;
}
