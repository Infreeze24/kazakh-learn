"use client";

import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { Lookup, SavedWord, WordInfo } from "@/lib/word-types";
import { askGeminiAction, lookupWordAction, removeWordAction, saveWordAction } from "./word-actions";

type Token = { text: string; isWord: boolean; start: number };

// Слово — это буквы подряд; дефис и апостроф внутри слова не разрывают его
const WORD = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;

function tokenize(content: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of content.matchAll(WORD)) {
    const start = match.index;
    if (start > last) tokens.push({ text: content.slice(last, start), isWord: false, start: last });
    tokens.push({ text: match[0], isWord: true, start });
    last = start + match[0].length;
  }
  if (last < content.length) tokens.push({ text: content.slice(last), isWord: false, start: last });
  return tokens;
}

/** Предложение вокруг слова: от предыдущей точки до следующей. */
function sentenceAround(content: string, start: number, length: number): string {
  const before = content.slice(0, start);
  const from = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf("…"),
    before.lastIndexOf("\n"),
  );
  const rest = content.slice(start + length);
  const end = rest.search(/[.!?…\n]/);
  const to = end === -1 ? content.length : start + length + end + 1;
  return content.slice(from + 1, to).trim();
}

// Поля, которые можно поправить перед сохранением
type Draft = {
  lemma: string;
  translations: string;
  root: string;
  rootTranslations: string;
  example: string;
  exampleTranslation: string;
};

const toDraft = (info: WordInfo): Draft => ({
  lemma: info.lemma,
  translations: info.translations.join(", "),
  root: info.root,
  rootTranslations: info.rootTranslations.join(", "),
  example: info.example,
  exampleTranslation: info.exampleTranslation,
});

const EMPTY: Draft = {
  lemma: "",
  translations: "",
  root: "",
  rootTranslations: "",
  example: "",
  exampleTranslation: "",
};

const splitList = (value: string) =>
  value.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);

type Active =
  | { kind: "new"; token: Token; sentence: string }
  | { kind: "saved"; token: Token; word: SavedWord };

export function TextReader({
  textId,
  content,
  initialWords,
}: {
  textId: string;
  content: string;
  initialWords: SavedWord[];
}) {
  const tokens = useMemo(() => tokenize(content), [content]);
  const [words, setWords] = useState(initialWords);
  const [active, setActive] = useState<Active | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [asking, setAsking] = useState(false); // ждём ответ Gemini
  const edited = useRef(new Set<keyof Draft>()); // поля, которые поправили руками
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0); // номер запроса: ответы на старые нажатия игнорируем

  // Формы слов, которые уже в словаре: и как в тексте, и начальная
  const saved = useMemo(() => {
    const map = new Map<string, SavedWord>();
    for (const w of words) {
      map.set(w.word.toLowerCase(), w);
      if (!map.has(w.lemma)) map.set(w.lemma, w);
    }
    return map;
  }, [words]);

  function close() {
    request.current++;
    setActive(null);
    setDraft(null);
    setLookup(null);
    setAsking(false);
    setBusy(false);
    setError("");
  }

  async function pick(token: Token) {
    const id = ++request.current;
    setError("");
    setDraft(null);
    setLookup(null);
    setAsking(false);
    edited.current.clear();

    const existing = saved.get(token.text.toLowerCase());
    if (existing) {
      setBusy(false);
      setActive({ kind: "saved", token, word: existing });
      return;
    }

    const sentence = sentenceAround(content, token.start, token.text.length);
    setActive({ kind: "new", token, sentence });
    setBusy(true);
    const result = await lookupWordAction(token.text, sentence);
    if (request.current !== id) return; // уже нажали другое слово
    setBusy(false);
    if (result.ok) {
      setLookup(result.lookup);
      const first = result.lookup.options[0];
      setDraft(first ? toDraft(first) : { ...EMPTY, lemma: token.text.toLowerCase() });
    } else {
      // Словарь не ответил — поля всё равно нужны, чтобы вписать перевод самому
      setDraft({ ...EMPTY, lemma: token.text.toLowerCase() });
      setError(result.message);
    }
  }

  /** Gemini заполняет поля, но не трогает то, что исправлено руками. */
  async function ask() {
    if (active?.kind !== "new") return;
    const id = ++request.current;
    setAsking(true);
    setBusy(true);
    setError("");
    const result = await askGeminiAction(active.token.text, active.sentence);
    if (request.current !== id) return;
    setAsking(false);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setLookup(result.lookup);
    setDraft((current) => {
      const next = toDraft(result.lookup.options[0]);
      for (const key of edited.current) if (current) next[key] = current[key];
      return next;
    });
  }

  function choose(info: WordInfo) {
    edited.current.clear();
    setDraft(toDraft(info));
  }

  async function save() {
    if (active?.kind !== "new" || !draft) return;
    const id = ++request.current;
    setBusy(true);
    setError("");
    const result = await saveWordAction({
      textId,
      word: active.token.text,
      context: active.sentence,
      lemma: draft.lemma,
      root: draft.root,
      translations: splitList(draft.translations),
      rootTranslations: splitList(draft.rootTranslations),
      example: draft.example,
      exampleTranslation: draft.exampleTranslation,
    });
    if (request.current !== id) return;
    setBusy(false);
    if (result.ok) {
      setWords((list) => [...list, result.word]);
      close();
    } else {
      setError(result.message);
    }
  }

  async function remove(word: SavedWord) {
    const id = ++request.current;
    setBusy(true);
    const result = await removeWordAction(word.id);
    if (request.current !== id) return;
    setBusy(false);
    if (result.ok) {
      setWords((list) => list.filter((w) => w.id !== word.id));
      close();
    } else {
      setError(result.message);
    }
  }

  const field = (key: keyof Draft, label: string, lang?: string) => (
    <label className="flex flex-col gap-1 text-xs font-medium text-muted">
      {label}
      <input
        value={draft?.[key] ?? ""}
        onChange={(e) => {
          edited.current.add(key);
          setDraft((d) => (d ? { ...d, [key]: e.target.value } : d));
        }}
        lang={lang}
        className="field !py-1.5 text-base font-normal"
      />
    </label>
  );

  return (
    <>
      <p className="font-hand text-xl leading-none text-muted">
        нажми на непонятное слово · в словаре из этого текста: {words.length}
      </p>

      {/* whitespace-pre-wrap (в .reading) сохраняет абзацы так, как они были вставлены */}
      <article lang="kk" className="reading text-ink">
        {tokens.map((token) =>
          token.isWord ? (
            <button
              key={token.start}
              type="button"
              className="word"
              data-saved={saved.has(token.text.toLowerCase())}
              data-active={active?.token.start === token.start}
              onClick={() => pick(token)}
            >
              {token.text}
            </button>
          ) : (
            token.text
          ),
        )}
      </article>

      {words.length > 0 && (
        <Link href={`/test?text=${textId}`} className="btn self-start">
          Учить слова из этого текста
        </Link>
      )}

      {active &&
        createPortal(
          <aside data-keep-page className="word-panel tone" role="dialog" aria-label={`Слово ${active.token.text}`}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-ink" lang="kk">
                <span className="hl">{active.token.text}</span>
              </h2>
              <button type="button" onClick={close} className="choice" aria-label="Закрыть">
                ✕
              </button>
            </div>

            {active.kind === "saved" ? (
              <>
                <p className="text-ink">
                  <b lang="kk">{active.word.lemma}</b> — {active.word.translations.join(", ")}
                </p>
                {active.word.root !== active.word.lemma && (
                  <p className="text-sm text-muted">
                    корень: <b lang="kk">{active.word.root}</b>
                    {active.word.rootTranslations.length > 0 &&
                      ` — ${active.word.rootTranslations.join(", ")}`}
                  </p>
                )}
                {active.word.example && (
                  <p className="text-sm text-muted">
                    <span lang="kk" className="font-display text-base text-ink">
                      {active.word.example}
                    </span>
                    <br />
                    {active.word.exampleTranslation}
                  </p>
                )}
                <div className="flex items-center justify-between gap-3">
                  <span className="font-hand text-xl leading-none text-accent">уже в словаре</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(active.word)}
                    className="text-sm text-danger underline"
                  >
                    Убрать из словаря
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm italic text-muted" lang="kk">
                  {active.sentence}
                </p>
                {busy && !draft && (
                  <p className="font-hand text-2xl leading-none text-accent">Ищу в словаре…</p>
                )}
                {draft && (
                  <>
                    {lookup?.options[0]?.isKazakhWord === false && (
                      <p className="note border-warn-line bg-warn-bg text-warn-ink">
                        Похоже, это не казахское слово (имя, число или слово из другого языка).
                      </p>
                    )}
                    {lookup && lookup.options.length === 0 && (
                      <p className="note border-warn-line bg-warn-bg text-warn-ink">
                        В словаре такого слова нет. Спроси Gemini или впиши перевод сам.
                        {lookup.english && <> Есть перевод на английский: {lookup.english}.</>}
                      </p>
                    )}
                    {lookup && lookup.options.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-muted">Какое слово подходит?</span>
                        {lookup.options.map((info) => (
                          <button
                            key={info.lemma}
                            type="button"
                            className="choice"
                            aria-pressed={draft.lemma === info.lemma}
                            onClick={() => choose(info)}
                          >
                            <b lang="kk">{info.lemma}</b> — {info.translations[0]}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {field("lemma", "Начальная форма", "kk")}
                      {field("translations", "Перевод (через запятую)")}
                      {field("root", "Корень", "kk")}
                      {field("rootTranslations", "Перевод корня")}
                    </div>
                    {field("example", "Пример", "kk")}
                    {field("exampleTranslation", "Перевод примера")}
                    {lookup && lookup.options.length > 0 && (
                      <p className="text-xs text-muted">
                        {lookup.source === "gemini" ? (
                          "Ответ Gemini. Он может ошибаться — поправь, если видишь неточность."
                        ) : (
                          <>
                            Из{" "}
                            <a
                              className="underline"
                              href={`https://ru.wiktionary.org/wiki/${encodeURIComponent(
                                lookup.options.find((o) => o.lemma === draft.lemma)?.lemma ??
                                  lookup.options[0].lemma,
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Викисловаря
                            </a>{" "}
                            (CC BY-SA). Проверь, подходит ли перевод к предложению.
                          </>
                        )}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3">
                      <button type="button" disabled={busy} onClick={save} className="btn">
                        {busy && !asking ? "Сохраняю…" : "Сохранить в словарь"}
                      </button>
                      <button type="button" disabled={busy} onClick={ask} className="choice">
                        {asking
                          ? "Gemini думает…"
                          : lookup?.source === "gemini"
                            ? "Спросить Gemini заново"
                            : lookup?.options.length
                              ? "Дополнить через Gemini"
                              : "Спросить Gemini"}
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            <p aria-live="polite" className="text-sm text-danger">
              {error}
            </p>
          </aside>,
          document.body,
        )}
    </>
  );
}
