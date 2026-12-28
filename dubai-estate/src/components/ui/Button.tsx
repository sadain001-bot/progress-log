import Link from "next/link";
import { cn } from "@/lib/format";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "gold" | "danger";
type Size = "sm" | "md" | "lg";
const base = "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-100";
const variants: Record<Variant, string> = { primary: "bg-navy text-white hover:bg-navy-600", secondary: "border border-line bg-white text-ink hover:border-ink-300 hover:bg-mist", ghost: "text-ink-700 hover:bg-mist", gold: "bg-gold text-white hover:bg-gold-600", danger: "bg-red-600 text-white hover:bg-red-700" };
const sizes: Record<Size, string> = { sm: "h-9 px-3 text-[13px]", md: "h-11 px-4 text-[14px]", lg: "h-12 px-6 text-[15px]" };

export function Button({ variant = "primary", size = "md", className, ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
export function LinkButton({ href, variant = "primary", size = "md", className, children }: { href: string; variant?: Variant; size?: Size; className?: string; children: ReactNode }) {
  return <Link href={href} className={cn(base, variants[variant], sizes[size], className)}>{children}</Link>;
}
