import type { MetadataRoute } from "next";
import { championSlugs } from "@/lib/champion-builds";
import { getSet, getSetIndex } from "@/lib/data";
import { CURRENT_SET_ID, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/builder", "/nostalgia"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  const sets = getSetIndex().map((s) => ({
    url: `${SITE_URL}/sets/${s.id}`,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
  const current = getSet(CURRENT_SET_ID);
  const champions = current
    ? [...championSlugs(current).values()].map((slug) => ({
        url: `${SITE_URL}/sets/${CURRENT_SET_ID}/tuong/${slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      }))
    : [];
  return [...pages, ...sets, ...champions];
}
