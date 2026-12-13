-- Таблицы kazakh-learn. Выполнить один раз: Supabase → SQL Editor → вставить → Run.

-- Тексты, которые ты добавляешь
create table if not exists texts (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  content    text not null,
  created_at timestamptz not null default now()
);

-- Слова, отмеченные в текстах
create table if not exists words (
  id            uuid primary key default gen_random_uuid(),
  text_id       uuid not null references texts(id) on delete cascade,
  word          text not null,              -- как слово написано в тексте: «кітаптарымды»
  lemma         text not null,              -- начальная форма: «кітап»
  translations  text[] not null,            -- 2–3 перевода: {книга}
  context       text,                       -- предложение, где слово встретилось
  stage         smallint not null default 1 check (stage between 1 and 3), -- часть теста
  interval_days integer not null default 0, -- через сколько дней повторять
  due_at        timestamptz not null default now(), -- когда показать в тесте
  created_at    timestamptz not null default now(),
  unique (text_id, lemma)
);

-- История: каждый ответ в тесте
create table if not exists answers (
  id          uuid primary key default gen_random_uuid(),
  word_id     uuid not null references words(id) on delete cascade,
  stage       smallint not null check (stage between 1 and 3),
  correct     boolean not null,
  answered_at timestamptz not null default now()
);

create index if not exists words_text_id_idx on words (text_id);
create index if not exists words_due_at_idx on words (due_at);
create index if not exists answers_word_id_idx on answers (word_id);
create index if not exists answers_answered_at_idx on answers (answered_at);

-- Защита: включаем RLS и не добавляем правил.
-- Тогда читать и писать может только наш сервер с секретным ключом.
alter table texts   enable row level security;
alter table words   enable row level security;
alter table answers enable row level security;

-- Доступ к таблицам только для сервера (роль service_role — это наш секретный ключ).
-- В новых проектах Supabase таблицы из SQL Editor по умолчанию закрыты для всех.
-- Ролям anon и authenticated доступ НЕ даём: сайт личный.
grant select, insert, update, delete on texts, words, answers to service_role;

-- ───── Дополнение от 2026-12-07: корень слова и пример ─────
-- Выполнить один раз в SQL Editor. Повторный запуск безопасен.
alter table words add column if not exists root text;                -- корень: «оқу»
alter table words add column if not exists root_translations text[]; -- переводы корня
alter table words add column if not exists example text;             -- пример на казахском
alter table words add column if not exists example_translation text; -- перевод примера

-- ───── Дополнение от 2026-12-14: общий словарик ─────
-- Здесь лежат готовые ответы Викисловаря и Gemini, чтобы не искать слово дважды.
-- Выполнить один раз в SQL Editor. Повторный запуск безопасен.
create table if not exists dictionary (
  form       text primary key,       -- как слово написано в тексте: «қаладан»
  source     text not null check (source in ('wiktionary', 'gemini')),
  options    jsonb not null,         -- варианты: начальная форма, переводы, корень, пример
  updated_at timestamptz not null default now()
);
alter table dictionary enable row level security;
grant select, insert, update, delete on dictionary to service_role;
