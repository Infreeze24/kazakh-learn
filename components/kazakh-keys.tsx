"use client";

const KAZAKH_LETTERS = ["ә", "ғ", "қ", "ң", "ө", "ұ", "ү", "һ", "і"];

/** Кнопки букв, которых нет в русской раскладке. field — поле, куда вставлять букву. */
export function KazakhKeys({ field }: { field: () => HTMLInputElement | null }) {
  function insert(letter: string) {
    const el = field();
    if (!el) return;
    const from = el.selectionStart ?? el.value.length;
    const to = el.selectionEnd ?? from;
    if (el.value.length - (to - from) >= el.maxLength) return;
    el.setRangeText(letter, from, to, "end");
    el.focus();
  }

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Казахские буквы">
      {KAZAKH_LETTERS.map((letter) => (
        <button
          key={letter}
          type="button"
          className="choice min-h-11 min-w-11 justify-center font-display !text-xl"
          lang="kk"
          // не забираем курсор из поля — клавиатура телефона остаётся открытой
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => insert(letter)}
        >
          {letter}
        </button>
      ))}
    </div>
  );
}
