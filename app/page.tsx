const sections = [
  {
    title: "Мои тексты",
    text: "Вставь казахский текст и отметь слова, которые не понимаешь.",
  },
  {
    title: "Мои слова",
    text: "Все отмеченные слова с переводом, по текстам, из которых они взяты.",
  },
  {
    title: "Тест дня",
    text: "5–10 слов: выбери перевод, выбери казахское слово, напиши перевод сам.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-sky-700">kazakh-learn</p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Қош келдің! Учим казахские слова из твоих текстов
        </h1>
        <p className="text-zinc-600">
          Читай, отмечай непонятные слова и повторяй их каждый день.
        </p>
      </header>

      <ul className="grid gap-4 sm:grid-cols-3">
        {sections.map((s) => (
          <li
            key={s.title}
            className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4"
          >
            <h2 className="font-semibold text-zinc-900">{s.title}</h2>
            <p className="text-sm text-zinc-600">{s.text}</p>
            <span className="mt-auto text-xs text-zinc-400">скоро</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
