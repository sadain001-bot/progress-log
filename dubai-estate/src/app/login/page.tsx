import type { Metadata } from "next";
import { AuthForm } from "@/components/forms/AuthForm";
import { DEMO_PASSWORD } from "@/lib/server/store";

export const metadata: Metadata = { title: "Login / Register", robots: { index: false } };
const DEMO = [["superadmin@demo.ae", "Super Admin"], ["admin@demo.ae", "Admin"], ["manager@demo.ae", "Property Manager"], ["agent@demo.ae", "Agent"], ["content@demo.ae", "Content Manager"], ["user@demo.ae", "Registered User"]];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account";
  return (
    <div className="container grid max-w-5xl gap-10 py-14 md:grid-cols-2">
      <div className="card p-6"><AuthForm next={next} initialMode={sp.mode === "register" ? "register" : "login"} /></div>
      {process.env.ENABLE_DEMO_ACCOUNTS !== "false" ? (
        <div className="rounded-2xl border border-dashed border-line p-6 text-[13.5px]">
          <div className="font-display text-[17px] font-semibold">Demo accounts</div>
          <p className="mt-1 text-ink-500">Password for all: <code className="rounded bg-mist px-1.5 py-0.5">{DEMO_PASSWORD}</code>. Disable in production with <code>ENABLE_DEMO_ACCOUNTS=false</code>.</p>
          <ul className="mt-3 space-y-1.5">{DEMO.map(([e, r]) => <li key={e} className="flex justify-between"><code>{e}</code><span className="text-ink-400">{r}</span></li>)}</ul>
        </div>
      ) : null}
    </div>
  );
}
