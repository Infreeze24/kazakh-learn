import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Страницы, которые видны без входа. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/welcome", "/register", "/login", "/privacy"].map((path) => ({ url: SITE_URL + path }));
}
