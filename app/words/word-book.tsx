"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { WordGroup } from "@/lib/words";
import { byRoot } from "@/lib/roots";
import { OWN_WORDS, OWN_WORDS_TITLE, type SavedWord } from "@/lib/word-types";
import { deleteWordAction, editWordAction } from "./actions";
import { AddWordForm } from "./add-word-form";

type Mode = "words" | "roots";

const STAGES = ["", "лёгкий", "нормальный", "сложный"];

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "words", label: "Слова", hint: "кітапхана — библиотека" },
  { id: "roots", label: "Корни", hint: "кітап — книга" },
];

export function WordBook({ initialGroups }: { initialGroups: WordGroup[] }) {
  const [groups, setGroups] = useState(initialGroups);
  const [mode, setMode] = useState<Mode>("words");

  const replaceWord = (word: SavedWord) =>
    setGroups((gs) =>
      gs.map((g) => ({ ...g, words: g.words.map((w) => (w.id === word.id ? word : w)) })),
    );
  const dropWord = (id: string) =>
    setGroups((gs) =>
      gs
        .map((g) => ({ ...g, words: g.words.filter((w) => w.id !== id) }))
        .filter((g) => g.words.length > 0),
    );

  const addWord = (word: SavedWord) =>
    setGroups((gs) => {
      const own = gs.find((g) => g.textId === OWN_WORDS);
      return [
        { textId: OWN_WORDS, title: OWN_WORDS_TITLE, words: [...(own?.words ?? []), word] },
        ...gs.filter((g) => g !== own),
      ];
    });

  const total = groups.reduce((n, g) => n + g.words.length, 0);
  const totalRoots = groups.reduce((n, g) => n + byRoot(g.words).length, 0);

  // Форма стоит на одном и том же месте и в пустом словаре, и в полном:
  // иначе после первого слова она бы закрылась
  return (
    <div className="flex flex-col gap-8">
      <AddWordForm onAdd={addWord} />

      {groups.length === 0 && (
        <p className="text-muted">
          Словарь пока пуст. Добавь своё слово или открой любой{" "}
          <Link href="/texts" className="marker font-semibold text-ink">
            текст
          </Link>{" "}
          и нажми на незнакомое.
        </p>
      )}

      {groups.length > 0 && (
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
              <span className="text-xs text-muted" lang="kk">
                {m.hint}
              </span>
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {mode === "words"
            ? `Слов в словаре: ${total}.`
            : `Корней: ${totalRoots}. Корень — часть слова без окончаний и суффиксов; от одного корня образуется много слов.`}
        </p>
      </section>
      )}

      {groups.map((group) => (
        <section key={group.textId} className="flex flex-col gap-1">
          <h2 className="flex flex-wrap items-baseline justify-between gap-x-4">
            {group.textId === OWN_WORDS ? (
              <span className="font-display text-xl font-semibold text-ink">{group.title}</span>
            ) : (
              <Link
                href={`/texts/${group.textId}`}
                className="marker font-display text-xl font-semibold text-ink"
              >
                {group.title}
              </Link>
            )}
            <span className="font-hand text-xl leading-none text-muted">
              {mode === "words"
                ? `слов: ${group.words.length}`
                : `корней: ${byRoot(group.words).length}`}
            </span>
          </h2>
          <Link
            href={`/test?text=${group.textId}`}
            className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
          >
            {group.textId === OWN_WORDS ? "Учить эти слова →" : "Учить слова из этого текста →"}
          </Link>

          {mode === "words" ? (
            <ul className="flex flex-col">
              {group.words.map((w) => (
                <WordRow key={w.id} word={w} onChange={replaceWord} onDelete={dropWord} />
              ))}
            </ul>
          ) : (
            <ul className="flex flex-col">
              {byRoot(group.words).map((r) => (
                <li key={r.root} className="row !flex-col !items-stretch !gap-1">
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-display text-lg font-semibold text-ink" lang="kk">
                      {r.root}
                    </span>
                    <span className="text-ink">
                      {r.translations.length ? r.translations.join(", ") : "перевод корня не записан"}
                    </span>
                  </div>
                  <p className="text-sm text-muted">
                    слова с этим корнем:{" "}
                    <span lang="kk">{r.words.map((w) => w.lemma).join(", ")}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

function WordRow({
  word,
  onChange,
  onDelete,
}: {
  word: SavedWord;
  onChange: (word: SavedWord) => void;
  onDelete: (id: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function save(form: FormData) {
    startTransition(async () => {
      const result = await editWordAction(word.id, {
        translations: String(form.get("translations") ?? ""),
        root: String(form.get("root") ?? ""),
        rootTranslations: String(form.get("rootTranslations") ?? ""),
      });
      if (result.ok) {
        onChange(result.word);
        setMessage("Сохранено.");
      } else {
        setMessage(result.message);
      }
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteWordAction(word.id);
      if (result.ok) onDelete(word.id);
      else setMessage(result.message);
    });
  }

  return (
    <li className="row !block">
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-lg font-semibold text-ink" lang="kk">
            {word.lemma}
          </span>
          <span className="text-ink">{word.translations.join(", ")}</span>
          <span className="ml-auto font-hand text-lg leading-none text-muted group-open:hidden">
            подробнее
          </span>
          <span className="ml-auto hidden font-hand text-lg leading-none text-muted group-open:inline">
            свернуть
          </span>
        </summary>

        <div className="flex flex-col gap-3 pb-2 pt-3">
          <p className="text-sm text-muted">
            Уровень слова: <span className="font-semibold text-ink">{STAGES[word.stage]}</span> ({word.stage} из 3)
          </p>
          {word.context && (
            <p className="text-sm text-muted">
              В тексте: <span className="italic text-ink" lang="kk">{word.context}</span>
            </p>
          )}
          {word.example && (
            <p className="text-sm text-muted">
              Пример: <span className="text-ink" lang="kk">{word.example}</span>
              {word.exampleTranslation && <> — {word.exampleTranslation}</>}
            </p>
          )}

          <form action={save} className="flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-sm text-muted">
              Перевод (через запятую)
              <input
                name="translations"
                className="field"
                defaultValue={word.translations.join(", ")}
                maxLength={200}
              />
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm text-muted">
                Корень
                <input name="root" className="field" defaultValue={word.root} maxLength={60} lang="kk" />
              </label>
              <label className="flex flex-col gap-1 text-sm text-muted">
                Перевод корня
                <input
                  name="rootTranslations"
                  className="field"
                  defaultValue={word.rootTranslations.join(", ")}
                  maxLength={200}
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="btn" disabled={pending}>
                {pending ? "Сохраняю…" : "Сохранить правку"}
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={pending}
                className="text-sm font-semibold text-danger underline-offset-4 hover:underline"
              >
                Убрать из словаря
              </button>
              <p aria-live="polite" className="text-sm text-muted">
                {message}
              </p>
            </div>
          </form>
        </div>
      </details>
    </li>
  );
}
