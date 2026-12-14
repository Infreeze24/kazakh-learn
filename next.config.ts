import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Без кнопки Next.js в углу экрана; об ошибках в коде он всё равно сообщит
  devIndicators: false,
  // Разрешаем открывать сайт в режиме разработки с телефона в той же сети Wi-Fi
  // (адреса домашней сети). На Vercel эта настройка не действует.
  allowedDevOrigins: ["10.*.*.*", "192.168.*.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
