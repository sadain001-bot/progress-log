import type { MetadataRoute } from "next";
import { abs } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/account", "/compare", "/search", "/saved"] }], sitemap: abs("/sitemap.xml") };
}
