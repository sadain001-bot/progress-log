import type { Metadata } from "next";
import { InvestmentCalculator } from "@/components/calc/InvestmentCalculator";

export const metadata: Metadata = { title: "Dubai Property Investment Calculator", description: "Mortgage payment, gross and net rental yield, cash flow, initial cash and ROI — including DLD fees, agency commission and mortgage registration.", alternates: { canonical: "/calculator" } };

export default async function CalculatorPage({ searchParams }: { searchParams: Promise<{ price?: string; rent?: string }> }) {
  const sp = await searchParams;
  const price = Number(sp.price), rent = Number(sp.rent);
  return (
    <div className="container py-10">
      <div className="eyebrow">Tools</div>
      <h1 className="h-display mt-2 text-[36px]">Property investment calculator</h1>
      <p className="mt-2 max-w-2xl text-ink-500">Model a Dubai purchase: financing, running costs and acquisition fees. Results update instantly as you edit.</p>
      <div className="card mt-8 p-6"><InvestmentCalculator initial={{ ...(price > 0 ? { price } : {}), ...(rent > 0 ? { annualRent: rent } : {}) }} /></div>
    </div>
  );
}
