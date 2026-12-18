"use client";

import { useEffect, useRef, useState } from "react";
import { checkGuessAction } from "../actions";
import { plural } from "@/lib/plural";
import type { QuizEntry } from "@/lib/quiz";
import { getSetting } from "@/lib/settings";
import { playVictory, playWrong } from "@/lib/sound";
import { ATTEMPTS, KEY_ROWS, isLetter, keyMarks, markGuess, shuffled, type Mark } from "@/lib/wordle";
import { PhotoButtons, useResultPhoto } from "./result-photo";

const MARK_NAMES: Record<Mark, string> = {
  right: "на своём месте",
  near: "есть в слове, но не здесь",
  none: "нет в слове",
};

// Уже проверенные слова: второй раз сервер не спрашиваем
const checked = new Map<string, boolean>();

type Game = { queue: QuizEntry[]; guesses: string[]; typed: string; message: string };

export function Wordle({ words }: { words: QuizEntry[] }) {
  const [game, setGame] = useState<Game | null>(null);

  function next() {
    const rest = game?.queue.slice(1) ?? [];
    const queue = rest.length > 0 ? rest : shuffled(words, game?.queue[0].key);
    setGame({ queue, guesses: [], typed: "", message: "" });
  }

  if (!game) {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-ink">
          Угадай казахское слово из своего словаря за {ATTEMPTS} попыток. Вводи настоящие слова: случайный
          набор букв не засчитается. После каждой попытки буквы меняют цвет:
        </p>
        <ul className="flex flex-col gap-2 text-ink">
          {(Object.keys(MARK_NAMES) as Mark[]).map((mark) => (
            <li key={mark} className="flex items-center gap-3">
              <span className="wl-tile !w-9" data-mark={mark} lang="kk" aria-hidden="true">
                қ
              </span>
              {MARK_NAMES[mark]}
            </li>
          ))}
        </ul>
        {words.length < 10 && (
          <p className="text-sm text-muted">
            Для игры {plural(words.length, "подходит", "подходят", "подходят")} {words.length}{" "}
            {plural(words.length, "слово", "слова", "слов")}. Чем больше сохранишь из текстов, тем
            интереснее.
          </p>
        )}
        <button type="button" className="btn self-start" onClick={next}>
          Играть
        </button>
      </div>
    );
  }
  return <Board key={game.queue[0].key} game={game} setGame={setGame} onNext={next} words={words} />;
}

function Board({
  game,
  setGame,
  onNext,
  words,
}: {
  game: Game;
  setGame: (game: Game) => void;
  onNext: () => void;
  words: QuizEntry[];
}) {
  const [checking, setChecking] = useState(false);
  const { guesses, typed, message } = game;
  const entry = game.queue[0];
  const word = entry.key;
  const won = guesses.at(-1) === word;
  const over = won || guesses.length === ATTEMPTS;
  const known = keyMarks(guesses, word);
  const photo = useResultPhoto(won, guesses, entry);

  function press(key: string) {
    if (over || checking) return;
    if (key === "Backspace") {
      setGame({ ...game, typed: typed.slice(0, -1), message: "" });
    } else if (key === "Enter") {
      submit();
    } else if (isLetter(key) && typed.length < word.length) {
      setGame({ ...game, typed: typed + key, message: "" });
    }
  }

  async function submit() {
    const missing = word.length - typed.length;
    if (missing > 0) {
      setGame({
        ...game,
        message: `Не хватает ещё ${missing} ${plural(missing, "буквы", "букв", "букв")}.`,
      });
      return;
    }
    if (guesses.includes(typed)) {
      setGame({ ...game, message: "Это слово ты уже пробовал." });
      return;
    }
    // Слова из своего словаря знаем и так, остальные проверяем по общему словарику
    if (!words.some((w) => w.key === typed)) {
      let real = checked.get(typed);
      if (real === undefined) {
        setChecking(true);
        setGame({ ...game, message: "Проверяю слово…" });
        real = await checkGuessAction(typed).catch(() => true);
        checked.set(typed, real);
        setChecking(false);
      }
      if (!real) {
        setGame({ ...game, message: "Такого слова не знаю. Попытка не потрачена." });
        return;
      }
    }
    setGame({ ...game, guesses: [...guesses, typed], typed: "", message: "" });
    if (getSetting("sound") === "off") return;
    if (typed === word) playVictory();
    else if (guesses.length + 1 === ATTEMPTS) playWrong();
  }

  // На телефоне поле с клавиатурой должно целиком попасть на экран
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    // Фигурные скобки нужны: новый Chrome возвращает отсюда Promise, а React ждёт функцию
    box.current?.scrollIntoView({ block: "nearest" });
  }, []);

  // Обычная клавиатура: русская или казахская раскладка
  useEffect(() => {
    if (over) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest?.("dialog, input, textarea")) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === "Enter") {
        // На других кнопках и ссылках Enter должен работать как обычно
        if (event.repeat || target.closest?.("a, button:not(.wl-key)")) return;
        event.preventDefault();
      } else if (/^[a-z]$/.test(key)) {
        setGame({ ...game, message: "Включи русскую или казахскую раскладку." });
        return;
      }
      press(key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section
      ref={box}
      data-keep-page={over ? undefined : true}
      className="flex scroll-my-3 flex-col gap-3 sm:gap-5"
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- картинка нарисована в браузере
        <img
          src={photo.url}
          alt={`Вордл, ${guesses.length} из ${ATTEMPTS}: ${word} — ${entry.translations.join(", ")}`}
          className="wl-photo"
        />
      ) : (
        <>
          <p className="font-hand text-2xl leading-none text-muted">
            {word.length} {plural(word.length, "буква", "буквы", "букв")}
          </p>

          <ol className="wl-board" style={{ "--n": word.length } as React.CSSProperties}>
            {Array.from({ length: ATTEMPTS }, (_, row) => {
              const guess = guesses[row];
              const marks = guess ? markGuess(guess, word) : [];
              const letters = guess ?? (row === guesses.length ? typed : "");
              return (
                <li key={row}>
                  {[...word].map((_, i) => (
                    <span
                      key={i}
                      className="wl-tile"
                      lang="kk"
                      data-mark={marks[i]}
                      data-filled={!guess && letters[i] ? true : undefined}
                      style={{ "--i": i } as React.CSSProperties}
                    >
                      {letters[i]}
                      {marks[i] && <span className="sr-only"> {MARK_NAMES[marks[i]]}</span>}
                    </span>
                  ))}
                </li>
              );
            })}
          </ol>

          <p aria-live="polite" className="min-h-5 text-center text-sm text-warn-ink">
            {message}
          </p>
        </>
      )}

      {over ? (
        <div className="flex flex-col gap-3" aria-live="polite">
          <h2 className="font-hand text-3xl leading-none text-accent">
            {won ? "угадал!" : "не получилось"}
          </h2>
          {!photo && (
            <>
              <p className="text-ink">
                <strong className="font-display text-xl" lang="kk">
                  {word}
                </strong>{" "}
                — {entry.translations.join(", ")}
              </p>
              {entry.example && (
                <p className="text-sm text-muted">
                  Пример: <span className="text-ink" lang="kk">{entry.example}</span>
                  {entry.exampleTranslation && <> — {entry.exampleTranslation}</>}
                </p>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn" onClick={onNext} autoFocus>
              Следующее слово
            </button>
            {photo && <PhotoButtons photo={photo} />}
          </div>
        </div>
      ) : (
        <div className="-mx-3 flex flex-col gap-1.5 sm:mx-auto sm:w-full sm:max-w-xl" role="group" aria-label="Клавиатура">
          {KEY_ROWS.map((row, r) => (
            <div key={r} className="flex justify-center gap-1">
              {r === 3 && (
                <button type="button" className="wl-key wl-key-wide" onClick={() => press("Enter")}>
                  Ввод
                </button>
              )}
              {row.map((letter) => {
                const mark = known.get(letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    className="wl-key"
                    lang="kk"
                    data-mark={mark}
                    aria-label={mark ? `${letter}, ${MARK_NAMES[mark]}` : letter}
                    onClick={() => press(letter)}
                  >
                    {letter}
                  </button>
                );
              })}
              {r === 3 && (
                <button
                  type="button"
                  className="wl-key wl-key-wide"
                  aria-label="Стереть букву"
                  onClick={() => press("Backspace")}
                >
                  ⌫
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
