"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  buildQuiz,
  checkTyped,
  minEntries,
  toEntries,
  type Question,
  type QuizEntry,
  type QuizLevel,
  type QuizMode,
} from "@/lib/quiz";
import { getSetting } from "@/lib/settings";
import { playRight, playVictory, playWrong } from "@/lib/sound";
import type { WordGroup } from "@/lib/words";
import { saveAnswerAction } from "./actions";

const MODES: { id: QuizMode; label: string; hint: string }[] = [
  { id: "words", label: "Слова", hint: "оқушы — ученик" },
  { id: "roots", label: "Корни", hint: "оқу — читать" },
];

const LEVELS: { id: QuizLevel; label: string; hint: string }[] = [
  { id: 1, label: "Лёгкий", hint: "казахское → выбрать русское" },
  { id: 2, label: "Нормальный", hint: "русское → выбрать казахское" },
  { id: 3, label: "Сложный", hint: "русское → написать казахское" },
];

type Round = { questions: Question[]; index: number; picked: string | null; wrong: QuizEntry[] };

export function Quiz({
  groups,
  initialTextId,
}: {
  groups: WordGroup[];
  initialTextId: string | null;
}) {
  // Отмеченные тексты. Пусто — значит «все тексты».
  const [textIds, setTextIds] = useState<string[]>(initialTextId ? [initialTextId] : []);
  const [mode, setMode] = useState<QuizMode>("words");
  const [level, setLevel] = useState<QuizLevel>(1);
  const [round, setRound] = useState<Round | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const streak = useRef(0);

  // all — весь словарь: из него берём неверные варианты, поэтому тест работает
  // и для текста, где сохранено всего одно-два слова. entries — что спрашиваем.
  const all = toEntries(groups.flatMap((g) => g.words), mode);
  const entries =
    textIds.length === 0
      ? all
      : toEntries(groups.filter((g) => textIds.includes(g.textId)).flatMap((g) => g.words), mode);

  function toggleText(id: string) {
    const next = textIds.includes(id) ? textIds.filter((t) => t !== id) : [...textIds, id];
    setTextIds(next.length === groups.length ? [] : next); // отмечены все — это «все тексты»
  }

  function start(ask: QuizEntry[]) {
    streak.current = 0;
    setSaveFailed(false);
    setRound({ questions: buildQuiz(ask, all, level), index: 0, picked: null, wrong: [] });
  }

  function pick(key: string) {
    if (!round || round.picked !== null) return;
    const { entry } = round.questions[round.index];
    const correct = key === entry.key;
    setRound({ ...round, picked: key, wrong: correct ? round.wrong : [...round.wrong, entry] });

    // Звук ответа есть в любом режиме, кроме «Нет». Верные подряд звучат всё выше.
    const audible = getSetting("sound") !== "off";
    if (correct) {
      if (audible) playRight(streak.current);
      streak.current += 1;
    } else {
      if (audible) playWrong();
      streak.current = 0;
    }

    if (entry.wordId) {
      saveAnswerAction(entry.wordId, level, correct)
        .then((ok) => !ok && setSaveFailed(true))
        .catch(() => setSaveFailed(true));
    }
  }

  function next() {
    if (!round) return;
    const finished = round.index + 1 === round.questions.length;
    if (finished && round.wrong.length === 0 && getSetting("sound") !== "off") playVictory();
    setRound({ ...round, index: round.index + 1, picked: null });
  }

  if (round && round.index < round.questions.length) {
    return (
      <QuestionCard
        key={round.index}
        round={round}
        level={level}
        all={all}
        onPick={pick}
        onNext={next}
        onStop={() => setRound(null)}
      />
    );
  }

  if (round && round.questions.length > 0) {
    const total = round.questions.length;
    const right = total - round.wrong.length;
    return (
      <section className="flex flex-col gap-5">
        <div>
          <h2 className="font-hand text-3xl leading-none text-accent">
            {round.wrong.length === 0 ? "без единой ошибки!" : "готово"}
          </h2>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            Верно {right} из {total}
          </p>
        </div>

        {round.wrong.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-muted">Стоит повторить</h3>
            <ul className="flex flex-col">
              {round.wrong.map((e) => (
                <li key={e.key} className="row !justify-start">
                  <span className="font-display text-lg font-semibold text-ink" lang="kk">
                    {e.key}
                  </span>
                  <span className="text-ink">{e.translations.join(", ")}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {saveFailed && (
          <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">
            Часть ответов не записалась в историю: база не отвечала.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          {round.wrong.length > 0 && (
            <button type="button" className="btn" onClick={() => start(round.wrong)}>
              Повторить ошибки
            </button>
          )}
          <button type="button" className="choice" onClick={() => start(entries)}>
            Ещё раз
          </button>
          <button type="button" className="choice" onClick={() => setRound(null)}>
            Сменить уровень
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <section className="flex flex-col gap-2">
        <h2 className="font-hand text-3xl leading-none text-accent">что учить</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Что учить">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="choice flex-col !items-start !gap-0"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
            >
              <span className="font-display text-base font-semibold">{m.label}</span>
              <span className="text-xs text-muted">{m.hint}</span>
            </button>
          ))}
        </div>
      </section>

      {groups.length > 1 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-hand text-3xl leading-none text-accent">из каких текстов</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Из каких текстов">
            <button
              type="button"
              className="choice"
              aria-pressed={textIds.length === 0}
              onClick={() => setTextIds([])}
            >
              <span className="font-semibold">Все тексты</span>
              <span className="text-xs text-muted">{all.length}</span>
            </button>
            {groups.map((g) => (
              <button
                key={g.textId}
                type="button"
                className="choice min-w-0 max-w-full"
                aria-pressed={textIds.includes(g.textId)}
                onClick={() => toggleText(g.textId)}
              >
                <span className="truncate font-semibold">{g.title}</span>
                <span className="text-xs text-muted">{toEntries(g.words, mode).length}</span>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted">
            Можно отметить несколько. Число — сколько {mode === "words" ? "слов" : "корней"} в тексте.
          </p>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-hand text-3xl leading-none text-accent">сложность</h2>
        <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Сложность">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              className="choice flex-col !items-start !gap-0"
              aria-pressed={level === l.id}
              onClick={() => setLevel(l.id)}
            >
              <span className="font-display text-base font-semibold">{l.label}</span>
              <span className="text-xs text-muted">{l.hint}</span>
            </button>
          ))}
        </div>
      </section>

      {all.length < minEntries(level) ? (
        <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">
          Слишком мало {mode === "words" ? "разных слов" : "разных корней"}: нужно {minEntries(level)}, сейчас{" "}
          {all.length}. Добавь их из своих{" "}
          <Link href="/texts" className="font-semibold underline underline-offset-4">
            текстов
          </Link>
          .
        </p>
      ) : entries.length === 0 ? (
        <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">
          У слов из этого текста не записан перевод корня. Добавь его на вкладке «Слова» или выбери
          другой текст.
        </p>
      ) : (
        <button type="button" className="btn self-start" onClick={() => start(entries)}>
          Начать тест
        </button>
      )}
    </div>
  );
}

function QuestionCard({
  round,
  level,
  all,
  onPick,
  onNext,
  onStop,
}: {
  round: Round;
  level: QuizLevel;
  all: QuizEntry[];
  onPick: (key: string) => void;
  onNext: () => void;
  onStop: () => void;
}) {
  const { questions, index, picked } = round;
  const { entry, prompt, options } = questions[index];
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
          вопрос {index + 1} из {questions.length}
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
              {index + 1 < questions.length ? "Дальше" : "Результат"}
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
