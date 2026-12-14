import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { plural } from "@/lib/plural";
import { requireUser } from "@/lib/session";
import { getStats } from "@/lib/stats";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = { title: "Пульт — kazakh-learn", robots: { index: false } };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-hand text-3xl leading-none text-accent">{title}</h2>
      {children}
    </section>
  );
}

function Numbers({ items }: { items: [label: string, value: string | number][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse border-b border-line pb-2">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-display text-2xl font-bold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Panel() {
  const user = await requireUser();
  if (!user.isOwner) notFound(); // остальным не говорим, что такая страница есть
  const stats = await getStats();
  if (typeof stats === "string") {
    return (
      <p className="note self-start border-warn-line bg-warn-bg text-warn-ink">
        {stats === "no-setup"
          ? "Выполни в Supabase последний блок supabase/schema.sql: без него считать нечем."
          : "База данных не отвечает. Попробуй чуть позже."}
      </p>
    );
  }

  const online = stats.people.filter((p) => p.online);
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  return (
    <>
      <AutoRefresh />
      <Section title="сейчас на сайте">
        <p className="text-ink">
          <b className="font-display text-4xl">{online.length}</b>{" "}
          {plural(online.length, "человек", "человека", "человек")}
          {online.length > 0 && <>: {online.map((p) => p.name).join(", ")}</>}
        </p>
        <p className="text-sm text-muted">
          Считаются только вошедшие. Обновлено в {stats.time}, дальше само каждые 30 секунд.
        </p>
      </Section>

      <Section title="люди">
        <Numbers
          items={[
            ["всего аккаунтов", stats.registered],
            ["новых за 7 дней", stats.registered_week],
            ["заходили сегодня", stats.active_today],
            ["заходили за 7 дней", stats.active_week],
            ["со вторым шагом входа", stats.two_step],
          ]}
        />
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm text-ink">
            <thead className="text-muted">
              <tr>
                {["Имя", "Был здесь", "С нами с", "Тексты", "Слова", "Ответы"].map((title) => (
                  <th key={title} className="py-2 pr-4 font-medium">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.people.map((p) => (
                <tr key={p.name} className="border-t border-line">
                  <td className="py-2 pr-4 font-semibold">{p.name}</td>
                  <td className="py-2 pr-4">
                    {p.online ? <span className="font-semibold text-ok-ink">на сайте</span> : p.seen}
                  </td>
                  <td className="py-2 pr-4">{p.since}</td>
                  <td className="py-2 pr-4">{p.texts}</td>
                  <td className="py-2 pr-4">{p.words}</td>
                  <td className="py-2 pr-4">{p.answers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {stats.registered > stats.people.length && (
          <p className="text-sm text-muted">Показаны {stats.people.length} последних.</p>
        )}
      </Section>

      <Section title="учёба">
        <Numbers
          items={[
            ["текстов", stats.texts],
            ["слов", stats.words],
            ["слов в общем словарике", stats.dictionary],
            ["ответов в тестах", stats.answers],
            ["ответов сегодня", stats.answers_today],
          ]}
        />
      </Section>

      <Section title="сайт">
        <Numbers
          items={[
            ["место в базе из 500 МБ", `${(stats.db_bytes / 1024 / 1024).toFixed(1)} МБ`],
            ["ответ базы", `${stats.replyMs} мс`],
            ...(commit ? [["версия сайта", commit] as [string, string]] : []),
          ]}
        />
      </Section>
    </>
  );
}

/** Страница только для хозяина сайта. */
export default function AdminPage() {
  return (
    <main className="flex flex-col gap-9">
      <h1 className="font-display text-3xl font-bold text-ink">
        <span className="hl">Пульт</span>
      </h1>
      <Suspense fallback={<p className="text-muted">Загружаю…</p>}>
        <Panel />
      </Suspense>
    </main>
  );
}
