// Отрезает казахские окончания, чтобы найти слово в словаре:
// «қаладан» → «қала», «келді» → «келу». Это догадки: какие из них настоящие
// слова, решает словарь (lib/wiktionary.ts).

export type Stem = {
  lemma: string; // возможная начальная форма
  kind: "noun" | "verb";
  cut: number; // сколько букв отрезано
};

const list = (s: string) => s.split(" ");

// Окончания имён — от конца слова к началу
const PERSON = list("мын мін бын бін пын пін сың сің сыз сіз мыз міз быз біз пыз піз дай дей тай тей");
const CASE = list(
  "ндағы ндегі дағы дегі тағы тегі ның нің дың дің тың тің нан нен дан ден тан тен мен бен пен нда нде да де та те ға ге қа ке на не ды ді ты ті ны ні а е н",
);
const POSSESSIVE = list("ымыз іміз мыз міз ыңыз іңіз ңыз ңіз ым ім ың ің сы сі м ң ы і");
const PLURAL = list("лар лер дар дер тар тер");
const COMPARE = list("ырақ ірек рақ рек");

// Окончания глаголов
const VERB_PERSON = list(
  "сыздар сіздер сыңдар сіңдер ңыздар ңіздер ңдар ңдер мын мін бын бін пын пін сың сің сыз сіз мыз міз быз біз пыз піз ңыз ңіз ды ді м ң қ к",
);
const TENSE = list(
  "атын етін йтын йтін ғалы гелі қалы келі ғанша генше қанша кенше майынша мейінше ған ген қан кен мақ мек бақ бек пақ пек йық йік айық ейік йын йін айын ейін сын сін ыңыз іңіз ғы гі қы кі ып іп ды ді ты ті ар ер са се а е й р п",
);
const NEGATIVE = list("май мей бай бей пай пей мас мес бас бес пас пес ма ме ба бе па пе");

const VOWELS = "аәеёиоөуұүыіэюя";
const BACK = "аоұыёя";
const FRONT = "әеөүіэ";

const lastVowel = (s: string) => [...s].reverse().find((c) => VOWELS.includes(c));

/** Окончание «звучит» как слово: твёрдое к твёрдому, мягкое к мягкому. */
function inHarmony(stem: string, suffix: string): boolean {
  const s = lastVowel(stem);
  const x = [...suffix].find((c) => VOWELS.includes(c));
  if (!s) return false;
  if (!x || ["мен", "бен", "пен"].includes(suffix)) return true;
  if (BACK.includes(s)) return !FRONT.includes(x);
  if (FRONT.includes(s)) return !BACK.includes(x);
  return true; // и, у бывают и твёрдыми, и мягкими
}

/** Два гласных или лишний согласный на стыке не встречаются: «оқы» + «ды», но не «оқ» + «ы» + «ды». */
function joins(stem: string, suffix: string, group: string[]): boolean {
  const open = "аәеоөұүыіэ".includes(stem.at(-1)!); // основа на гласный
  if (VOWELS.includes(suffix[0])) return !open;
  if (suffix.length === 1 && !["қ", "к"].includes(suffix)) return open || stem.endsWith("у");
  if (group === CASE && /^[дт][ыі]$/.test(suffix)) return !open; // после гласного было бы «ны»
  return true;
}

/** Каждое слово — как есть и без одного из окончаний. */
function peel(words: Set<string>, suffixes: string[]): Set<string> {
  const out = new Set(words);
  for (const word of words) {
    for (const suffix of suffixes) {
      const stem = word.slice(0, -suffix.length);
      if (stem.length >= 2 && word.endsWith(suffix) && inHarmony(stem, suffix) && joins(stem, suffix, suffixes)) {
        out.add(stem);
      }
    }
  }
  return out;
}

/** «кітаб(ы)» → «кітап», «халқ(ы)» → «халық» */
function restore(stem: string): string[] {
  const out = [stem];
  const pair: Record<string, string> = { б: "п", г: "к", ғ: "қ" };
  const end = stem.at(-1)!;
  const hard = pair[end] ? stem.slice(0, -1) + pair[end] : stem;
  if (hard !== stem) out.push(hard);
  const prev = stem.at(-2);
  if (stem.length >= 3 && prev && !VOWELS.includes(end) && !VOWELS.includes(prev)) {
    const vowel = FRONT.includes(lastVowel(stem) ?? "") ? "і" : "ы";
    out.push(hard.slice(0, -1) + vowel + hard.at(-1));
  }
  return out;
}

/** Основа глагола → словарная форма на -у: «кел» → «келу», «оқы» → «оқу» */
function infinitives(stem: string): string[] {
  const end = stem.at(-1)!;
  if (end === "ы" || end === "і") return [stem.slice(0, -1) + "у"];
  if (end === "и") return [stem.slice(0, -1) + "у"]; // оқи(ды) → оқу
  if (end === "я") return [stem.slice(0, -1) + "ю"]; // қоя(ды) → қою
  if (end === "й") return [stem.slice(0, -1) + "ю"];
  if (end === "у") return [stem.slice(0, -1) + "бу", stem.slice(0, -1) + "у"]; // тауып → табу
  return [stem + "у"];
}

// Местоимения меняются не по правилам
const PRONOUNS: Record<string, string> = Object.fromEntries(
  [
    "мен менің маған мені менде менен менімен",
    "сен сенің саған сені сенде сенен сенімен",
    "ол оның оған оны онда одан онымен",
    "бұл бұның мұның бұған бұны мұны бұнда мұнда бұдан мұнымен",
    "сол соның соған соны сонда содан сонымен",
  ].flatMap((row) => {
    const [lemma, ...forms] = list(row);
    return forms.map((form) => [form, lemma]);
  }),
);

/** Возможные начальные формы, самые похожие на слово — первыми. */
export function stems(input: string): Stem[] {
  const word = input.toLowerCase();
  if (PRONOUNS[word]) return [{ lemma: PRONOUNS[word], kind: "noun", cut: 0 }];
  const found = new Map<string, Stem>();
  const add = (lemma: string, kind: Stem["kind"], cut: number) => {
    const old = found.get(lemma);
    if (lemma.length >= 2 && (!old || cut < old.cut)) found.set(lemma, { lemma, kind, cut });
  };

  add(word, "noun", 0);
  const start = new Set([word]);
  const noPossessive = peel(peel(peel(start, PERSON), CASE), POSSESSIVE);
  const nouns = peel(peel(noPossessive, PLURAL), COMPARE);
  for (const stem of nouns) {
    for (const lemma of stem === word ? [stem] : restore(stem)) {
      add(lemma, "noun", word.length - stem.length);
    }
  }

  // Глагол: сразу с личным окончанием или как имя («келгендер», «жазуға»)
  const forms = peel(new Set([...peel(start, VERB_PERSON), ...nouns]), TENSE);
  for (const stem of peel(forms, NEGATIVE)) {
    if (stem === word) continue;
    for (const lemma of infinitives(stem)) add(lemma, "verb", word.length - stem.length);
  }

  return [...found.values()].sort((a, b) => a.cut - b.cut);
}
