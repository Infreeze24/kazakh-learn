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

-- ───── Дополнение от 2026-12-14: аккаунты ─────
-- Почту и пароль (в зашифрованном виде) хранит сам Supabase в auth.users,
-- здесь — остальное. Выполнить один раз. Повторный запуск безопасен.
create table if not exists profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  name            text not null,                  -- имя для входа, как его написали
  name_key        text not null unique,           -- то же имя маленькими буквами
  is_owner        boolean not null default false, -- хозяин сайта: его ключ Gemini — в настройках сервера
  gemini_key      text,                           -- свой ключ Gemini, зашифрован сервером
  session_version integer not null default 1,     -- +1 при смене пароля: старые входы перестают работать
  created_at      timestamptz not null default now()
);
-- Хозяин может быть только один
create unique index if not exists profiles_one_owner_idx on profiles (is_owner) where is_owner;

-- Чьи это тексты и слова. У старых записей пусто, пока хозяин не заберёт их себе.
alter table texts add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table words add column if not exists user_id uuid references auth.users(id) on delete cascade;
create index if not exists texts_user_id_idx on texts (user_id);
create index if not exists words_user_id_idx on words (user_id);

-- Счётчик попыток: мешает подбирать пароли и создавать аккаунты сотнями
create table if not exists limits (
  key      text primary key,
  hits     integer not null default 1,
  reset_at timestamptz not null
);

-- Засчитывает попытку. true — ещё можно, false — слишком часто.
create or replace function hit_limit(p_key text, p_max integer, p_seconds integer)
returns boolean language plpgsql security invoker set search_path = public as $$
declare
  total integer;
begin
  delete from limits where reset_at < now() and key <> p_key;
  insert into limits (key, hits, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    hits     = case when limits.reset_at < now() then 1 else limits.hits + 1 end,
    reset_at = case when limits.reset_at < now() then excluded.reset_at else limits.reset_at end
  returning hits into total;
  return total <= p_max;
end $$;

alter table profiles enable row level security;
alter table limits   enable row level security;
grant select, insert, update, delete on profiles, limits to service_role;
revoke execute on function hit_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function hit_limit(text, integer, integer) to service_role;

-- ───── Дополнение от 2026-12-14: второй шаг входа ─────
-- Выполнить один раз. Повторный запуск безопасен.
create table if not exists two_factor (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  secret    text not null,                  -- общий с телефоном секрет, зашифрован сервером
  confirmed boolean not null default false, -- false — настройку начали, но код ещё не ввели
  last_step bigint not null default 0,      -- последний принятый код: второй раз он не подойдёт
  recovery  text[] not null default '{}'    -- запасные коды, только в виде хешей
);
alter table two_factor enable row level security;
grant select, insert, update, delete on two_factor to service_role;

-- ───── Дополнение от 2026-12-14: пульт хозяина (/admin) ─────
-- Выполнить один раз. Повторный запуск безопасен.
alter table profiles add column if not exists last_seen_at timestamptz; -- когда человек был на сайте

-- Все цифры одним запросом. Отдаёт только количество, без самих текстов и слов.
create or replace function site_stats()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'registered',      (select count(*) from profiles),
    'registered_week', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'active_today',    (select count(*) from profiles where last_seen_at >= t.today),
    'active_week',     (select count(*) from profiles where last_seen_at > now() - interval '7 days'),
    'texts',           (select count(*) from texts),
    'words',           (select count(*) from words),
    'answers',         (select count(*) from answers),
    'answers_today',   (select count(*) from answers where answered_at >= t.today),
    'dictionary',      (select count(*) from dictionary),
    'two_step',        (select count(*) from two_factor where confirmed),
    'db_bytes',        pg_database_size(current_database()),
    'users', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', p.name,
        'created_at', p.created_at,
        'last_seen_at', p.last_seen_at,
        'texts', (select count(*) from texts x where x.user_id = p.id),
        'words', (select count(*) from words w where w.user_id = p.id),
        'answers', (select count(*) from answers a join words w on w.id = a.word_id where w.user_id = p.id)
      ) order by p.last_seen_at desc nulls last, p.created_at desc), '[]'::jsonb)
      from (select * from profiles order by last_seen_at desc nulls last, created_at desc limit 200) p
    )
  )
  -- Полночь по Астане (UTC+5)
  from (select date_trunc('day', now() at time zone interval '5 hours') at time zone interval '5 hours' as today) t;
$$;
revoke execute on function site_stats() from public, anon, authenticated;
grant execute on function site_stats() to service_role;
notify pgrst, 'reload schema';

-- ───── Дополнение от 2026-12-17: свои слова без текста ─────
-- Выполнить один раз. Повторный запуск безопасен.
alter table words alter column text_id drop not null; -- пусто — слово добавлено вручную
-- Одно и то же своё слово нельзя добавить дважды
create unique index if not exists words_own_lemma_idx on words (user_id, lemma) where text_id is null;
