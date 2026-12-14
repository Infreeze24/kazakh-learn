import type { MetadataRoute } from "next";
import { GUEST_PAGES, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return GUEST_PAGES.map((path) => ({ url: SITE_URL + path }));
}
