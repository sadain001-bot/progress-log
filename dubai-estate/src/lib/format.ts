export const fmtAED = (v: number | undefined | null, opts: { compact?: boolean } = {}) => {
  if (v === undefined || v === null || !isFinite(v)) return "—";
  if (opts.compact) {
    if (v >= 1_000_000) return `AED ${(v / 1_000_000).toFixed(v >= 10_000_000 ? 1 : 2).replace(/\.0+$/, "")}M`;
    if (v >= 1_000) return `AED ${Math.round(v / 1_000)}K`;
  }
  return `AED ${Math.round(v).toLocaleString("en-US")}`;
};
export const fmtNum = (v: number | undefined | null, d = 0) =>
  v === undefined || v === null || !isFinite(v) ? "—" : v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
export const fmtPct = (v: number | undefined | null, d = 1) => (v === undefined || v === null || !isFinite(v) ? "—" : `${v.toFixed(d)}%`);
export const bedsLabel = (b: number) => (b === 0 ? "Studio" : `${b} Bed${b > 1 ? "s" : ""}`);
export const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const titleCase = (s: string) => s.replace(/[-_]/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
