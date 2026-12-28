export const SITE = {
  name: "Manzil Intelligence",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  description: "Explore Dubai properties, communities, buildings, prices, rental opportunities and investment insights — with every figure labelled by source and reliability.",
};
export const abs = (p: string) => `${SITE.url}${p.startsWith("/") ? p : `/${p}`}`;
