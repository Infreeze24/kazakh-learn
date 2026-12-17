import { Suspense } from "react";
import type { Metadata } from "next";
import { Caveat, Inter, Lora, Pacifico } from "next/font/google";
import { Background } from "@/components/background";
import { DailyPopup } from "@/components/daily-popup";
import { Heartbeat } from "@/components/heartbeat";
import { InkSplash } from "@/components/ink-splash";
import { SiteNav } from "@/components/site-nav";
import { SoundLayer } from "@/components/sound-layer";
import { SETTINGS_INIT_SCRIPT } from "@/lib/settings-options";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";
import "./winter.css";
import "./theme-real.css";

// Все шрифты с расширенной кириллицей: нужны буквы ә ғ қ ң ө ұ ү һ і.
// Next.js требует писать настройки шрифта прямо здесь, без общей переменной.
const inter = Inter({
  variable: "--font-inter", // основной текст
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});
const lora = Lora({
  variable: "--font-lora", // заголовки и текст для чтения
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});
const caveat = Caveat({
  variable: "--font-caveat", // пометки «от руки»
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

const pacifico = Pacifico({
  variable: "--font-pacifico", // только название сайта в шапке
  weight: "400",
  subsets: ["cyrillic", "cyrillic-ext"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${SITE_NAME} — казахские слова из твоих текстов`,
  description:
    "Сөзбақ (Sozbaq) — сад слов. Читай тексты на казахском, отмечай непонятные слова, смотри перевод и корень, повторяй в ежедневном тесте. Бесплатно.",
  // Подтверждает для Google Search Console, что сайт наш. Не секрет, но не удаляй.
  verification: { google: "AIBi0VJU6G7MWKBTCcmAnRj6FcJp7d9rBZOwXS-D27M" },
  openGraph: { siteName: SITE_NAME, locale: "ru_RU", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Атрибуты data-* — настройки оформления. Скрипт ниже подставляет сохранённые
    // до показа страницы, поэтому suppressHydrationWarning: это ожидаемо.
    <html
      lang="ru"
      data-theme="light"
      data-tone="normal"
      data-bg="grid"
      data-sound="flute"
      data-motion="on"
      data-winter="auto"
      suppressHydrationWarning
      className={`${inter.variable} ${lora.variable} ${caveat.variable} ${pacifico.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_INIT_SCRIPT }} />
        <Background />
        <SoundLayer />
        <InkSplash />
        <div className="page mx-auto flex min-h-screen w-full max-w-3xl flex-col px-3 pb-10 pt-6 sm:px-6">
          {/* Suspense: вкладкам нужен адрес страницы, он известен только при запросе */}
          <Suspense fallback={<div className="h-[6.25rem]" />}>
            <SiteNav />
          </Suspense>
          <div className="sheet tone flex flex-1 flex-col">
            {/* следы времени на бумаге — видны только в теме «Шын» */}
            <span className="wear" aria-hidden="true" />
            {children}
          </div>
          <p className="on-desk mt-5 text-center font-hand text-lg text-muted">
            {SITE_NAME} · сад слов
          </p>
        </div>
        <Suspense>
          <DailyPopup />
          <Heartbeat />
        </Suspense>
      </body>
    </html>
  );
}
