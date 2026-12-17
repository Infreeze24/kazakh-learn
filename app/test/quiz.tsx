"use client";

import { useState } from "react";
import Link from "next/link";
import {
  buildQuiz,
  minEntries,
  toEntries,
  type Question,
  type QuizEntry,
  type QuizLevel,
  type QuizMode,
} from "@/lib/quiz";
import type { WordGroup } from "@/lib/words";
import { saveAnswerAction } from "./actions";
import { Round } from "./round";

const MODES: { id: QuizMode; label: string; hint: string }[] = [
  { id: "words", label: "Слова", hint: "оқушы — ученик" },
  { id: "roots", label: "Корни", hint: "оқу — читать" },
];

const LEVELS: { id: QuizLevel; label: string; hint: string }[] = [
  { id: 1, label: "Лёгкий", hint: "казахское → выбрать русское" },
  { id: 2, label: "Нормальный", hint: "русское → выбрать казахское" },
  { id: 3, label: "Сложный", hint: "русское → написать казахское" },
];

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
  const [round, setRound] = useState<{ id: number; questions: Question[] } | null>(null);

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
    setRound({ id: (round?.id ?? 0) + 1, questions: buildQuiz(ask, all, level) });
  }

  if (round) {
    return (
      <Round
        key={round.id}
        questions={round.questions}
        all={all}
        onAnswer={async ({ entry, level }, correct) =>
          entry.wordId ? saveAnswerAction(entry.wordId, level, correct) : true
        }
        onStop={() => setRound(null)}
      >
        {(wrong) => (
          <div className="flex flex-wrap gap-3">
            {wrong.length > 0 && (
              <button type="button" className="btn" onClick={() => start(wrong.map((q) => q.entry))}>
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
        )}
      </Round>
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
          {all.length}. Отметь их в{" "}
          <Link href="/texts" className="font-semibold underline underline-offset-4">
            текстах
          </Link>{" "}
          или добавь сам в{" "}
          <Link href="/words" className="font-semibold underline underline-offset-4">
            «Моих словах»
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
