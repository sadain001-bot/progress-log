"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, Sparkles } from "lucide-react";
import { DataBadge } from "../ui/DataBadge";

type Msg = { role: "user" | "assistant"; text: string; caveats?: string[]; sources?: string[]; engine?: string };
const EXAMPLES = ["Is Dubai South a good area for investment?", "Which buildings in JVC have better rental yields?", "Compare Business Bay and Dubai Marina", "What are the most affordable areas?"];

export function Assistant({ initial }: { initial?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const asked = useRef(false);
  async function ask(text: string) {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { role: "user", text }]);
    setQ(""); setBusy(true);
    try {
      const r = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: text }) });
      const d = await r.json();
      setMsgs((m) => [...m, r.ok ? { role: "assistant", text: d.answer, caveats: d.caveats, sources: d.sources, engine: d.engine } : { role: "assistant", text: d.error ?? "Something went wrong." }]);
    } finally { setBusy(false); }
  }
  useEffect(() => { if (initial && !asked.current) { asked.current = true; ask(initial); } }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="card flex min-h-[520px] flex-col p-5">
      <div className="flex-1 space-y-4">
        {!msgs.length ? <div><div className="flex items-center gap-2 text-[14px] font-semibold"><Sparkles className="h-4 w-4 text-gold" />Try asking</div><div className="mt-3 flex flex-wrap gap-2">{EXAMPLES.map((e) => <button key={e} onClick={() => ask(e)} className="chip">{e}</button>)}</div></div> : null}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-navy px-4 py-2.5 text-[14px] text-white" : "max-w-[95%] rounded-2xl rounded-bl-md bg-mist px-4 py-3 text-[14px]"}>
            <div className="whitespace-pre-line leading-relaxed">{m.text}</div>
            {m.sources?.length ? <div className="mt-2 flex flex-wrap gap-1.5">{m.sources.map((s) => <Link key={s} href={`/dubai/areas/${s}`} className="rounded-full bg-white px-2 py-0.5 text-[11.5px] text-navy ring-1 ring-line">{s}</Link>)}</div> : null}
            {m.caveats?.length ? <div className="mt-2 space-y-1 border-t border-line pt-2 text-[11.5px] text-ink-400">{m.caveats.map((c) => <div key={c}>⚠ {c}</div>)}<div className="flex items-center gap-1.5"><DataBadge v="estimated" label={m.engine === "llm" ? "AI answer" : "Rule-based answer"} /> Not investment advice.</div></div> : null}
          </div>
        ))}
        {busy ? <div className="h-10 w-40 animate-pulse rounded-2xl bg-mist" /> : null}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="mt-4 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} className="input" placeholder="Ask about any Dubai community…" aria-label="Question" />
        <button disabled={busy} className="grid h-11 w-12 place-items-center rounded-xl bg-navy text-white disabled:opacity-50" aria-label="Send"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
