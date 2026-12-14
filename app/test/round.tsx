"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { checkTyped, type Question, type QuizEntry } from "@/lib/quiz";
import { getSetting } from "@/lib/settings";
import { playRight, playVictory, playWrong } from "@/lib/sound";

/**
 * Прохождение вопросов и результат — общее для свободного и ежедневного теста.
 * onAnswer сохраняет ответ (false — не получилось), children — кнопки под результатом.
 * Новый тест — новый key.
 */
export function Round({
  questions,
  all,
  onAnswer,
  onStop,
  children,
}: {
  questions: Question[];
  all: QuizEntry[];
  onAnswer?: (question: Question, correct: boolean) => Promise<boolean>;
  onStop: () => void;
  children: (wrong: Question[]) => ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Question[]>([]);
  const [saveFailed, setSaveFailed] = useState(false);
  const inRow = useRef(0); // верных подряд — для звука

  function pick(key: string) {
    if (picked !== null) return;
    const question = questions[index];
    const correct = key === question.entry.key;
    setPicked(key);
    if (!correct) setWrong([...wrong, question]);

    // Звук ответа есть в любом режиме, кроме «Нет». Верные подряд звучат всё выше.
    const audible = getSetting("sound") !== "off";
    if (correct) {
      if (audible) playRight(inRow.current);
      inRow.current += 1;
    } else {
      if (audible) playWrong();
      inRow.current = 0;
    }

    onAnswer?.(question, correct)
      .then((ok) => !ok && setSaveFailed(true))
      .catch(() => setSaveFailed(true));
  }

  function next() {
    const finished = index + 1 === questions.length;
    if (finished && wrong.length === 0 && getSetting("sound") !== "off") playVictory();
    setIndex(index + 1);
    setPicked(null);
  }

  if (index < questions.length) {
    return (
      <QuestionCard
        key={index}
        question={questions[index]}
        index={index}
        total={questions.length}
        picked={picked}
        all={all}
        onPick={pick}
        onNext={next}
        onStop={onStop}
      />
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="font-hand text-3xl leading-none text-accent">
          {wrong.length === 0 ? "без единой ошибки!" : "готово"}
        </h2>
        <p className="mt-2 font-display text-2xl font-bold text-ink">
          Верно {questions.length - wrong.length} из {questions.length}
        </p>
      </div>

      {wrong.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted">Стоит повторить</h3>
          <ul className="flex flex-col">
            {wrong.map(({ entry }) => (
              <li key={entry.key} className="row !justify-start">
                <span className="font-display text-lg font-semibold text-ink" lang="kk">
                  {entry.key}
                </span>
                <span className="text-ink">{entry.translations.join(", ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {saveFailed && (
        <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">
          Часть ответов не записалась: база не отвечала.
        </p>
      )}

      {children(wrong)}
    </section>
  );
}

function QuestionCard({
  question,
  index,
  total,
  picked,
  all,
  onPick,
  onNext,
  onStop,
}: {
  question: Question;
  index: number;
  total: number;
  picked: string | null;
  all: QuizEntry[];
  onPick: (key: string) => void;
  onNext: () => void;
  onStop: () => void;
}) {
  const { entry, level, prompt, options } = question;
  const answered = picked !== null;
  const correct = picked === entry.key;

  // С клавиатуры: 1–4 — выбрать вариант
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const option = options[Number(event.key) - 1];
      if (option) onPick(option.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options, onPick]);

  return (
    <section data-keep-page className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-hand text-2xl leading-none text-muted">
          вопрос {index + 1} из {total}
        </p>
        <button
          type="button"
          onClick={onStop}
          className="text-sm text-muted underline-offset-4 hover:underline"
        >
          Закончить
        </button>
      </div>

      <div>
        <p className="text-sm text-muted">
          {level === 1
            ? "Выбери перевод"
            : level === 2
              ? "Выбери казахское слово"
              : "Напиши по-казахски"}
        </p>
        <h2
          className="mt-1 break-words font-display text-3xl font-bold text-ink"
          lang={level === 1 ? "kk" : "ru"}
        >
          {prompt}
        </h2>
      </div>

      {level === 3 && <TypedAnswer entry={entry} all={all} picked={picked} onPick={onPick} />}

      <div className="grid gap-3 empty:hidden sm:grid-cols-2">
        {options.map((o, i) => {
          const state = !answered
            ? undefined
            : o.key === entry.key
              ? "right"
              : o.key === picked
                ? "wrong"
                : "rest";
          return (
            <button
              key={o.key}
              type="button"
              className="choice answer"
              data-state={state}
              aria-disabled={answered}
              onClick={() => onPick(o.key)}
            >
              <span className="font-hand text-xl leading-none text-muted" aria-hidden="true">
                {i + 1}
              </span>
              <span className="min-w-0 break-words" lang={level === 1 ? "ru" : "kk"}>
                {o.label}
              </span>
              {(state === "right" || state === "wrong") && (
                <span className="ml-auto font-bold">
                  <span aria-hidden="true">{state === "right" ? "✓" : "✕"}</span>
                  <span className="sr-only">{state === "right" ? "верный ответ" : "твой ответ"}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="flex flex-col gap-3">
        {answered && (
          <>
            <p className="text-ink">
              <strong>{correct ? "Верно." : "Неверно."}</strong>{" "}
              <span lang="kk">{entry.key}</span> — {entry.translations.join(", ")}
            </p>
            {entry.example && (
              <p className="text-sm text-muted">
                Пример: <span className="text-ink" lang="kk">{entry.example}</span>
                {entry.exampleTranslation && <> — {entry.exampleTranslation}</>}
              </p>
            )}
            <button type="button" className="btn self-start" onClick={onNext} autoFocus>
              {index + 1 < total ? "Дальше" : "Результат"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}

const KAZAKH_LETTERS = ["ә", "ғ", "қ", "ң", "ө", "ұ", "ү", "һ", "і"];

/** Сложный уровень: поле для слова и кнопки букв, которых нет в русской раскладке. */
function TypedAnswer({
  entry,
  all,
  picked,
  onPick,
}: {
  entry: QuizEntry;
  all: QuizEntry[];
  picked: string | null;
  onPick: (key: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [hint, setHint] = useState("");
  const answered = picked !== null;
  const correct = picked === entry.key;

  function insert(letter: string) {
    const el = input.current;
    if (!el) return;
    const from = el.selectionStart ?? el.value.length;
    const to = el.selectionEnd ?? from;
    if (el.value.length - (to - from) >= el.maxLength) return;
    el.setRangeText(letter, from, to, "end");
    el.focus();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (answered) return;
    const typed = input.current?.value.trim() ?? "";
    if (!typed) {
      setHint("Напиши слово или нажми «Не знаю».");
      return;
    }
    const result = checkTyped(typed, entry, all);
    if (result === "synonym") {
      // Перевод подходит и к этому слову — за ошибку не считаем, даём ещё попытку
      setHint(`«${typed}» тоже подходит по переводу, но здесь загадано другое слово. Попробуй ещё.`);
      return;
    }
    setHint(result === "letters" ? "Почти! Слово то, но есть ошибка в казахских буквах." : "");
    onPick(result === "right" ? entry.key : `✕${typed}`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <input
        ref={input}
        className="field answer-input font-display text-xl"
        data-state={answered ? (correct ? "right" : "wrong") : undefined}
        aria-label="Слово по-казахски"
        lang="kk"
        maxLength={60}
        readOnly={answered}
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
      />

      {!answered && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Казахские буквы">
            {KAZAKH_LETTERS.map((letter) => (
              <button
                key={letter}
                type="button"
                className="choice min-h-11 min-w-11 justify-center font-display !text-xl"
                lang="kk"
                // не забираем курсор из поля — клавиатура телефона остаётся открытой
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => insert(letter)}
              >
                {letter}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn">
              Проверить
            </button>
            <button type="button" className="choice" onClick={() => onPick("✕")}>
              Не знаю
            </button>
          </div>
        </>
      )}

      <p aria-live="polite" className="text-sm text-warn-ink empty:hidden">
        {hint}
      </p>
    </form>
  );
}
