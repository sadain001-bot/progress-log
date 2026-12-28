"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="container py-24 text-center"><h1 className="h-display text-[30px]">Something went wrong</h1><p className="mt-2 text-ink-500">Please try again. The error has been logged.</p><button onClick={reset} className="chip chip-active mt-6">Retry</button></div>;
}
