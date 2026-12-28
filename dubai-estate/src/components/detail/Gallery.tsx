"use client";
import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { SmartImage } from "../ui/SmartImage";

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + images.length) % images.length));
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, images.length]);
  return (
    <>
      <div className="grid h-[300px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-2xl md:h-[440px]">
        <button onClick={() => setOpen(0)} className="relative col-span-4 row-span-2 md:col-span-2"><SmartImage src={images[0]} alt={alt} className="h-full w-full" w={1400} priority label /></button>
        {images.slice(1, 5).map((src, i) => <button key={i} onClick={() => setOpen(i + 1)} className="relative hidden md:block"><SmartImage src={src} alt={`${alt} ${i + 2}`} className="h-full w-full" w={600} /></button>)}
      </div>
      <button onClick={() => setOpen(0)} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-navy"><Expand className="h-4 w-4" />View all {images.length} photos (full screen)</button>
      {open !== null ? (
        <div className="fixed inset-0 z-[70] flex flex-col bg-black/95" role="dialog" aria-modal="true" aria-label="Photo viewer">
          <div className="flex items-center justify-between p-4 text-white"><span className="text-[13px]">{open + 1} / {images.length} · illustrative images</span><button onClick={() => setOpen(null)} aria-label="Close"><X className="h-6 w-6" /></button></div>
          <div className="relative flex flex-1 items-center justify-center px-12">
            <SmartImage src={images[open]} alt={alt} className="h-full max-h-[80vh] w-full max-w-5xl rounded-xl" w={2000} />
            <button onClick={() => setOpen((open - 1 + images.length) % images.length)} className="absolute left-3 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white" aria-label="Previous"><ChevronLeft /></button>
            <button onClick={() => setOpen((open + 1) % images.length)} className="absolute right-3 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white" aria-label="Next"><ChevronRight /></button>
          </div>
          <div className="flex justify-center gap-2 overflow-x-auto p-4">{images.map((src, i) => <button key={i} onClick={() => setOpen(i)} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg ring-2 ${i === open ? "ring-white" : "ring-transparent opacity-60"}`}><SmartImage src={src} alt="" className="h-full w-full" w={200} /></button>)}</div>
        </div>
      ) : null}
    </>
  );
}
