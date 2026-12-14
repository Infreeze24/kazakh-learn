import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Поисковикам можно всё, кроме служебных адресов. Чужие тексты и слова они не увидят:
// эти страницы без входа закрывает proxy.ts.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
