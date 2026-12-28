import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import { can, ROLE_LABEL, type Permission } from "@/lib/rbac";
import { db } from "@/lib/server/store";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV: { href: string; label: string; perm: Permission }[] = [
  { href: "/admin", label: "Overview", perm: "admin.access" },
  { href: "/admin/properties", label: "Listings", perm: "properties.own" },
  { href: "/admin/submissions", label: "Approval queue", perm: "submissions.review" },
  { href: "/admin/enquiries", label: "Enquiries", perm: "enquiries.manage" },
  { href: "/admin/catalog", label: "Areas, buildings & developers", perm: "catalog.manage" },
  { href: "/admin/agents", label: "Agents", perm: "agents.manage" },
  { href: "/admin/market", label: "Market data", perm: "market.manage" },
  { href: "/admin/import", label: "Import / export", perm: "import.run" },
  { href: "/admin/users", label: "Users & roles", perm: "users.manage" },
  { href: "/admin/audit", label: "Audit log", perm: "audit.view" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s || !can(s.role, "admin.access")) redirect("/login?next=/admin");
  const pending = db().submissions.filter((x) => x.status === "pending").length;
  const newEnq = db().enquiries.filter((x) => x.status === "new").length;
  return (
    <div className="container grid gap-8 py-8 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-line p-4">
          <div className="text-[12px] text-ink-400">Signed in as</div>
          <div className="truncate text-[14px] font-semibold">{s.name}</div>
          <div className="mt-1 inline-block rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy">{ROLE_LABEL[s.role]}</div>
        </div>
        <nav className="mt-4 flex flex-wrap gap-1 lg:flex-col" aria-label="Admin">
          {NAV.filter((n) => can(s.role, n.perm)).map((n) => (
            <Link key={n.href} href={n.href} className="flex items-center justify-between rounded-lg px-3 py-2 text-[13.5px] font-medium text-ink-700 hover:bg-mist">
              {n.label}
              {n.href === "/admin/submissions" && pending ? <span className="rounded-full bg-gold px-1.5 text-[11px] text-white">{pending}</span> : null}
              {n.href === "/admin/enquiries" && newEnq ? <span className="rounded-full bg-navy px-1.5 text-[11px] text-white">{newEnq}</span> : null}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
