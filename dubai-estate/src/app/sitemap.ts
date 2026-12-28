import type { MetadataRoute } from "next";
import { db } from "@/lib/server/store";
import { abs } from "@/lib/site";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const s = db();
  const now = new Date();
  const stat = ["/", "/buy", "/rent", "/sell", "/map", "/dubai/areas", "/dubai/buildings", "/dubai/projects", "/dubai/developers", "/insights", "/calculator", "/about", "/data-sources", "/legal/disclaimer"].map((p) => ({ url: abs(p), lastModified: now, changeFrequency: "daily" as const, priority: p === "/" ? 1 : 0.8 }));
  return [
    ...stat,
    ...s.communities.map((c) => ({ url: abs(`/dubai/areas/${c.slug}`), lastModified: new Date(c.updatedAt), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...s.buildings.map((b) => ({ url: abs(`/dubai/buildings/${b.slug}`), lastModified: new Date(b.updatedAt), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...s.projects.map((p) => ({ url: abs(`/dubai/projects/${p.slug}`), lastModified: new Date(p.updatedAt), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...s.developers.map((d) => ({ url: abs(`/dubai/developers/${d.slug}`), lastModified: new Date(d.updatedAt), changeFrequency: "monthly" as const, priority: 0.5 })),
    ...s.properties.filter((p) => p.status === "published").map((p) => ({ url: abs(`/dubai/property/${p.id}`), lastModified: new Date(p.updatedAt), changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
