import type { Property } from "./types";

export interface AskingStats {
  saleCount: number; rentCount: number;
  avgSalePrice?: number; medianSalePrice?: number; avgSalePsf?: number; avgAnnualRent?: number; avgRentPsf?: number;
  minSalePrice?: number; minAnnualRent?: number;
  /** Gross yield estimated from asking rents vs asking prices (per sq ft). ESTIMATE. */
  estGrossYield?: number;
  offPlanCount: number; readyCount: number;
  byBeds: { beds: number; label: string; sale: number; rent: number; avgSale?: number; avgRent?: number }[];
}

const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : undefined);
const median = (a: number[]) => {
  if (!a.length) return undefined;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function askingStats(props: Property[]): AskingStats {
  const live = props.filter((p) => p.status === "published");
  const sale = live.filter((p) => p.transaction === "sale" && p.propertyType !== "commercial");
  const rent = live.filter((p) => p.transaction === "rent" && p.propertyType !== "commercial");
  const salePsf = avg(sale.map((p) => p.price / p.sizeSqft));
  const rentPsf = avg(rent.map((p) => p.price / p.sizeSqft));
  return {
    saleCount: live.filter((p) => p.transaction === "sale").length,
    rentCount: live.filter((p) => p.transaction === "rent").length,
    avgSalePrice: avg(sale.map((p) => p.price)),
    medianSalePrice: median(sale.map((p) => p.price)),
    avgSalePsf: salePsf,
    avgAnnualRent: avg(rent.map((p) => p.price)),
    avgRentPsf: rentPsf,
    minSalePrice: sale.length ? Math.min(...sale.map((p) => p.price)) : undefined,
    minAnnualRent: rent.length ? Math.min(...rent.map((p) => p.price)) : undefined,
    estGrossYield: salePsf && rentPsf ? (rentPsf / salePsf) * 100 : undefined,
    offPlanCount: live.filter((p) => p.completion === "off-plan").length,
    readyCount: live.filter((p) => p.completion === "ready").length,
    byBeds: [0, 1, 2, 3, 4].map((b) => {
      const match = (p: Property) => (b === 4 ? p.bedrooms >= 4 : p.bedrooms === b) && p.propertyType !== "commercial";
      const s = sale.filter(match), r = rent.filter(match);
      return { beds: b, label: b === 0 ? "Studio" : b === 4 ? "4+ BR" : `${b} BR`, sale: s.length, rent: r.length, avgSale: avg(s.map((p) => p.price)), avgRent: avg(r.map((p) => p.price)) };
    }),
  };
}
