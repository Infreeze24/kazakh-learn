import { TestTabs } from "@/components/test-tabs";

export default function TestLayout({ children }: LayoutProps<"/test">) {
  return (
    <main className="flex flex-col gap-7">
      <header className="flex flex-col gap-2">
        <p className="font-hand text-2xl leading-none text-accent" lang="kk">
          өзіңді тексер
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          <span className="hl">Тест</span>
        </h1>
      </header>
      <TestTabs />
      {children}
    </main>
  );
}
