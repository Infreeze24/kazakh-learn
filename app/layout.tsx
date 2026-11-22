import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter с кириллицей: нужны буквы ә ғ қ ң ө ұ ү һ і
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

export const metadata: Metadata = {
  title: "kazakh-learn",
  description: "Личный сайт для изучения казахских слов из своих текстов",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 font-sans">
        {children}
      </body>
    </html>
  );
}
