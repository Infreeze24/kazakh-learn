// Поиск слова в Викисловаре (бесплатно, без ключа). Только для сервера.
// Переводы — из русской версии, корень чаще указан в английской.
// Тексты Викисловаря — под лицензией CC BY-SA, поэтому в карточке есть ссылка на источник.
import { stems, type Stem } from "./kazakh-stems";
import type { WordInfo } from "./word-types";

// Правила Викисловаря: с адресом сайта можно 200 запросов в минуту, без него — 10
const USER_AGENT = "sozbaq/1.0 (https://sozbaq.vercel.app)";
const TIMEOUT_MS = 8_000;
const MAX_TITLES = 50; // больше за один запрос Викисловарь не отдаёт
const MAX_OPTIONS = 3;

/** Ошибка с текстом, который можно показать пользователю. */
export class WiktionaryError extends Error {}

/** Вариант вместе с тем, как он получен: нужно, чтобы выбрать порядок. */
export type WikiOption = WordInfo & Pick<Stem, "kind" | "cut">;

type Page = { title: string; revisions?: { slots: { main: { content: string } } }[] };

async function fetchPages(lang: "ru" | "en", titles: string[]): Promise<Map<string, string>> {
  const pages = new Map<string, string>();
  if (titles.length === 0) return pages;
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "revisions",
    rvprop: "content",
    rvslots: "main",
    titles: titles.slice(0, MAX_TITLES).join("|"),
  });
  const res = await fetch(`https://${lang}.wiktionary.org/w/api.php?${params}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 429) {
    throw new WiktionaryError("Викисловарь просит не спешить. Подожди полминуты и нажми на слово ещё раз.");
  }
  if (!res.ok) throw new Error(`Wiktionary ${lang}: ${res.status}`);
  const data = (await res.json()) as { query?: { pages: Page[] } };
  if (!data.query) throw new Error(`Wiktionary ${lang}: пустой ответ`);
  for (const page of data.query.pages) {
    const text = page.revisions?.[0]?.slots.main.content;
    const section = text && (lang === "ru" ? ruSection(text) : enSection(text));
    if (section) pages.set(page.title, section);
  }
  return pages;
}

// ───── Разбор статей: они написаны вики-разметкой ─────

/** Казахская часть статьи (на одной странице бывают десятки языков). */
export function ruSection(text: string): string {
  const at = text.search(/\{\{-kk-\}\}/);
  return at < 0 ? "" : text.slice(at + 8).split(/^=\s*\{\{-/m)[0];
}

export function enSection(text: string): string {
  const match = text.match(/^==\s*Kazakh\s*==/m);
  if (match?.index === undefined) return "";
  return text.slice(match.index + match[0].length).split(/^==[^=]/m)[0];
}

/** Убирает разметку: {{шаблоны}}, [[ссылки]], пояснения в скобках. */
function plain(line: string): string {
  let text = line;
  for (let i = 0; i < 4 && text.includes("{{"); i++) text = text.replace(/\{\{[^{}]*\}\}/g, "");
  return text
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<ref[\s\S]*?(?:<\/ref>|\/>)|<[^>]+>|'{2,}/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Переводы: сначала по одному от каждого значения, потом остальные. */
export function ruTranslations(section: string): string[] {
  const homonyms = section
    .split(/^====\s*Значение\s*====\s*$/m)
    .slice(1)
    .map((part) =>
      part
        .split(/^=/m)[0]
        .split("\n")
        .filter((line) => /^#(?![#*:])/.test(line))
        .map((line) =>
          plain(line.slice(1))
            .split(/[;,]/)
            .map((t) => t.replace(/[.?—–]+$/, "").trim().toLowerCase())
            // только русские слова: в статьях иногда остаётся мусор
            .filter((t) => /^[а-яё][а-яё\s-]{0,39}$/.test(t)),
        )
        .filter((terms) => terms.length > 0),
    );
  const ordered = [
    ...homonyms.map((lines) => lines[0]?.[0]),
    ...homonyms.flatMap((lines) => lines.map((terms) => terms[0])),
    ...homonyms.flat(2),
  ];
  return [...new Set(ordered.filter((t): t is string => Boolean(t)))].slice(0, 4);
}

export function ruExample(section: string): Pick<WordInfo, "example" | "exampleTranslation"> {
  const text = section.replace(/\{\{выдел\|([^{}]*)\}\}/g, "$1");
  for (const match of text.matchAll(/\{\{пример\|([^{}]*)\}\}/g)) {
    const parts = match[1].split(/\|(?![^[]*\]\])/);
    const example = plain(parts.find((p) => !/^\s*[а-яё]+\s*=/i.test(p)) ?? "");
    const translation = plain(parts.find((p) => /^\s*перевод\s*=/.test(p))?.split("=")[1] ?? "");
    // одно-два слова — это словосочетание, а не пример
    if (example.split(" ").length >= 3 && translation) {
      return { example, exampleTranslation: translation };
    }
  }
  return { example: "", exampleTranslation: "" };
}

const KAZAKH = /^[а-яёәғқңөұүһі]{2,}$/;

/** Корень: в английской статье «сөз + -дік», в русской «корень1=сөз». */
export function findRoot(ru: string, en: string): string {
  const fromEn = en.match(
    /\{\{(?:\+?af|affix|\+?suf|suffix|surf|com|compound)\|kk\|([^|{}]+)/,
  )?.[1];
  const fromRu =
    ru.match(/\{\{морфо[^}]*?корень1?[ \t]*=[ \t]*([^|}\s]+)/)?.[1] ??
    ru.match(/\{\{морфо[^|}]*\|([^=|}\s]+)[|}]/)?.[1];
  for (const value of [fromEn, fromRu]) {
    const root = value?.replace(/-/g, "").trim().toLowerCase();
    if (root && KAZAKH.test(root)) return root;
  }
  return "";
}

function enGloss(section: string): string {
  const line = section.split("\n").find((l) => /^# *[^#*:]/.test(l) && plain(l.slice(1)));
  return line ? plain(line.slice(1)).slice(0, 80) : "";
}

/** Ищет слово в том виде, как оно стоит в тексте. */
export async function searchWiktionary(
  word: string,
): Promise<{ options: WikiOption[]; english: string }> {
  const candidates = stems(word).slice(0, MAX_TITLES);
  const titles = candidates.map((c) => c.lemma);
  // Английская версия — только дополнение: без неё обойдёмся
  const [ru, en] = await Promise.all([
    fetchPages("ru", titles),
    fetchPages("en", titles).catch(() => new Map<string, string>()),
  ]);

  const found = candidates
    .map((c) => ({ ...c, translations: ruTranslations(ru.get(c.lemma) ?? "") }))
    .filter((c) => c.translations.length > 0);
  if (found.length === 0) {
    const hit = candidates.find((c) => enGloss(en.get(c.lemma) ?? ""));
    return { options: [], english: hit ? `${hit.lemma} — ${enGloss(en.get(hit.lemma)!)}` : "" };
  }

  // Чем больше отрезано, тем меньше похоже на правду
  const best = found[0].cut;
  const chosen = found.filter((c) => c.cut <= best + 2).slice(0, MAX_OPTIONS);

  const roots = chosen.map((c) => findRoot(ru.get(c.lemma) ?? "", en.get(c.lemma) ?? ""));
  const rootPages = await fetchPages("ru", [
    ...new Set(roots.filter((root, i) => root && root !== chosen[i].lemma)),
  ]).catch(() => new Map<string, string>());

  const options = chosen.map((c, i): WikiOption => ({
    isKazakhWord: true,
    lemma: c.lemma,
    root: roots[i],
    translations: c.translations,
    rootTranslations:
      roots[i] === c.lemma ? c.translations : ruTranslations(rootPages.get(roots[i]) ?? ""),
    ...ruExample(ru.get(c.lemma) ?? ""),
    kind: c.kind,
    cut: c.cut,
  }));
  return { options, english: "" };
}
