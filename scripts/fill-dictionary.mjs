// Заполняет общий словарик (таблица dictionary) казахскими словами из Викисловаря.
// Запуск из папки проекта:
//   node scripts/fill-dictionary.mjs          — только посчитать, в базу не пишет
//   node scripts/fill-dictionary.mjs --write  — записать
// Уже сохранённые слова (в том числе от Gemini) не трогает. Ключи берёт из .env.local.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { createClient } from "@supabase/supabase-js";

// Код сайта импортирует файлы без «.ts» в конце — Node без подсказки их не находит
registerHooks({
  resolve(spec, context, next) {
    try {
      return next(spec, context);
    } catch (err) {
      if (spec.startsWith(".")) return next(spec + ".ts", context);
      throw err;
    }
  },
});
const { enSection, findRoot, ruExample, ruSection, ruTranslations } = await import("../lib/wiktionary.ts");

const USER_AGENT = "sozbaq/1.0 (https://sozbaq.vercel.app)";
const WRITE = process.argv.includes("--write");
const KAZAKH_WORD = /^[а-яёәғқңөұүһі]+(?:-[а-яёәғқңөұүһі]+)?$/; // с маленькой буквы: имена пропускаем
const SKIP = ["Бранные выражения/kk", "Грубые выражения/kk"]; // таким словам в учебном словаре не место

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(lang, params) {
  const url = `https://${lang}.wiktionary.org/w/api.php?` +
    new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params });
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) return res.json();
    if (attempt === 5) throw new Error(`Викисловарь ${lang}: ${res.status}`);
    await pause(attempt * 15_000); // попросили не спешить — ждём
  }
}

/** Все страницы категории. */
async function category(title) {
  const out = [];
  let cont;
  do {
    const data = await api("ru", {
      list: "categorymembers", cmtitle: `Категория:${title}`, cmtype: "page", cmlimit: "500",
      ...(cont ? { cmcontinue: cont } : {}),
    });
    out.push(...data.query.categorymembers.map((m) => m.title));
    cont = data.continue?.cmcontinue;
    await pause(300);
  } while (cont);
  return out;
}

/** Тексты статей, по 50 за запрос. */
async function pages(lang, titles, pick) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const data = await api(lang, {
      prop: "revisions", rvprop: "content", rvslots: "main", titles: titles.slice(i, i + 50).join("|"),
    });
    for (const page of data.query?.pages ?? []) {
      const text = page.revisions?.[0]?.slots.main.content;
      const section = text ? pick(text) : "";
      if (section) out.set(page.title, section);
    }
    if (i % 2000 === 0) console.log(`  ${lang}: ${i} из ${titles.length}`);
    await pause(300);
  }
  return out;
}

console.log("Список слов…");
const skip = new Set((await Promise.all(SKIP.map(category))).flat());
const verbs = new Set(await category("Казахские глаголы"));
const titles = [...new Set(await category("Казахский язык"))].filter(
  (t) => KAZAKH_WORD.test(t) && !skip.has(t),
);
console.log(`Слов: ${titles.length}. Читаю статьи…`);
const ru = await pages("ru", titles, ruSection);
const en = await pages("en", titles, enSection);

const rows = [];
for (const lemma of titles) {
  const translations = ruTranslations(ru.get(lemma) ?? "");
  if (translations.length === 0) continue;
  const root = findRoot(ru.get(lemma) ?? "", en.get(lemma) ?? "") || lemma;
  rows.push({
    form: lemma,
    source: "wiktionary",
    options: [{
      isKazakhWord: true,
      lemma,
      root,
      translations,
      rootTranslations: root === lemma ? translations : ruTranslations(ru.get(root) ?? ""),
      ...ruExample(ru.get(lemma) ?? ""),
      kind: verbs.has(lemma) ? "verb" : "noun",
      cut: 0,
    }],
  });
}
const roots = rows.filter((r) => r.options[0].root !== r.form).length;
const examples = rows.filter((r) => r.options[0].example).length;
console.log(`С переводом: ${rows.length}. С отдельным корнем: ${roots}. С примером: ${examples}.`);
for (const r of rows.filter((_, i) => i % Math.ceil(rows.length / 8) === 0)) {
  const o = r.options[0];
  console.log(`  ${o.lemma} — ${o.translations.join(", ")}${o.root !== o.lemma ? ` (корень ${o.root})` : ""}`);
}

if (!WRITE) {
  console.log("Это была проверка. Чтобы записать, запусти с --write.");
  process.exit(0);
}

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8").split(/\r?\n/)
    .map((line) => line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]),
);
const db = createClient(new URL(env.SUPABASE_URL).origin, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const before = (await db.from("dictionary").select("form", { count: "exact", head: true })).count ?? 0;
for (let i = 0; i < rows.length; i += 500) {
  // ignoreDuplicates: слово уже есть — оставляем как было
  const { error } = await db.from("dictionary").upsert(rows.slice(i, i + 500), { onConflict: "form", ignoreDuplicates: true });
  if (error) throw new Error(`База: ${error.code} ${error.message}`);
}
const after = (await db.from("dictionary").select("form", { count: "exact", head: true })).count ?? 0;
console.log(`В словарике было ${before}, стало ${after}: добавлено ${after - before}.`);
