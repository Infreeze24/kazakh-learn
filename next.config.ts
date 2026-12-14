import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Защита для всех страниц: сайт нельзя вставить в чужую страницу и обмануть нажатием,
  // а адреса наших страниц не уходят на другие сайты
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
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
