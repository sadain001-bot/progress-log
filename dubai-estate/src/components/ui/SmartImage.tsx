"use client";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/format";

/** Image with graceful fallback. Illustrative stock photography (Unsplash licence) unless uploaded by an agent. */
export function SmartImage({ src, alt, className, w = 1200, priority, label }: { src?: string; alt: string; className?: string; w?: number; priority?: boolean; label?: boolean }) {
  const [failed, setFailed] = useState(false);
  const url = !src ? undefined : src.startsWith("photo-") ? `https://images.unsplash.com/${src}?auto=format&fit=crop&w=${w}&q=72` : src;
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-navy-50 via-mist to-gold-50", className)}>
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-navy-100"><Building2 className="h-10 w-10" aria-hidden /></div>
      )}
      {label ? <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/45 px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wide text-white/90">Illustrative image</span> : null}
    </div>
  );
}
