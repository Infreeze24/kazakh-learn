"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Daily, DailyEntry } from "@/lib/daily";
import { inDays, plural } from "@/lib/plural";
import { buildQuestion, type Question } from "@/lib/quiz";
import { saveDailyAnswerAction } from "../actions";
import { Round } from "../round";

const SIZE = 10;

type State = {
  id: number;
  questions: Question[];
  taken: number; // сколько слов из daily.due уже спросили
  practice: boolean; // повтор ошибок: на расписание не влияет
};

export function DailyTest({ daily }: { daily: Daily }) {
  const router = useRouter();
  const [round, setRound] = useState<State | null>(null);
  const taken = round?.taken ?? 0;
  const rest = daily.due.length - taken;

  // Вид вопроса зависит от уровня слова: новое — выбрать перевод, знакомое — написать самому
  const ask = (entries: DailyEntry[]) => entries.map((e) => buildQuestion(e, daily.all, e.level));

  function start(size: number) {
    setRound({
      id: (round?.id ?? 0) + 1,
      questions: ask(daily.due.slice(taken, taken + size)),
      taken: Math.min(daily.due.length, taken + size),
      practice: false,
    });
  }

  function practise(wrong: Question[]) {
    setRound({
      id: (round?.id ?? 0) + 1,
      questions: wrong.map((q) => buildQuestion(q.entry, daily.all, q.level)),
      taken,
      practice: true,
    });
  }

  const more = rest > 0 && (
    <button type="button" className="choice" onClick={() => start(SIZE)}>
      Взять ещё {Math.min(SIZE, rest)} {plural(Math.min(SIZE, rest), "слово", "слова", "слов")}
    </button>
  );

  if (round) {
    return (
      <Round
        key={round.id}
        questions={round.questions}
        all={daily.all}
        onAnswer={
          round.practice
            ? undefined
            : async ({ entry, level }, correct) =>
                entry.wordId ? saveDailyAnswerAction(entry.wordId, level, correct) : true
        }
        onStop={() => {
          setRound(null);
          router.refresh(); // пересчитать, сколько слов осталось
        }}
      >
        {(wrong) => (
          <>
            {!round.practice && (
              <p className="text-muted">
                {wrong.length > 0
                  ? "Слова с ошибкой вернутся завтра, остальные — через несколько дней."
                  : "Эти слова вернутся через несколько дней."}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              {wrong.length > 0 && (
                <button type="button" className="btn" onClick={() => practise(wrong)}>
                  Повторить ошибки
                </button>
              )}
              {more}
              <Link href="/" className="choice">
                На главную
              </Link>
            </div>
          </>
        )}
      </Round>
    );
  }

  if (daily.left === 0) {
    return (
      <div className="flex flex-col gap-5">
        <p className="note self-start border-ok-line bg-ok-bg text-ok-ink">
          На сегодня всё.
          {daily.nextInDays && rest === 0 && ` Следующие слова — ${inDays(daily.nextInDays)}.`}
        </p>
        {more && <div>{more}</div>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink">
        Сегодня {daily.left} {plural(daily.left, "слово", "слова", "слов")}. Ответишь верно — слово
        вернётся через 3 дня, потом через неделю, потом ещё реже. Ошибёшься — вернётся завтра.
      </p>
      <button type="button" className="btn self-start" onClick={() => start(daily.left)}>
        Начать
      </button>
    </div>
  );
}
