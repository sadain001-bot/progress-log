import { ActionButton } from "@/components/admin/AdminClient";
import { SubmissionApprove } from "@/components/admin/SubmissionApprove";
import { db } from "@/lib/server/store";
import { fmtAED, fmtDate, titleCase, cn } from "@/lib/format";

export const dynamic = "force-dynamic";
export default function Submissions() {
  const s = db();
  return (
    <div>
      <h1 className="h-display text-[28px]">Approval queue</h1>
      <p className="text-[13px] text-ink-400">Owner/agent submissions from the Sell page. Checklist before approval: ownership evidence (title deed / Oqood), Form A / listing agreement, Trakheesi permit, price plausibility, photo rights.</p>
      <div className="mt-5 space-y-4">
        {s.submissions.length ? s.submissions.map((x) => {
          const c = s.communities.find((y) => y.id === x.communityId);
          return (
            <div key={x.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><span className="font-mono text-[12px]">{x.id}</span><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", x.status === "pending" ? "bg-amber-50 text-amber-700" : x.status === "approved" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>{x.status}</span></div>
                  <div className="mt-1 font-semibold">{x.bedrooms === 0 ? "Studio" : `${x.bedrooms} bed`} {titleCase(x.propertyType)} for {x.transaction} · {fmtAED(x.price)} · {x.sizeSqft} sq ft · AED {Math.round(x.price / x.sizeSqft)}/sq ft</div>
                  <div className="text-[13px] text-ink-500">{x.buildingName ? `${x.buildingName}, ` : ""}{c?.name} · submitted {fmtDate(x.createdAt)} by {x.ownerName} ({x.ownerEmail}, {x.ownerPhone})</div>
                  <p className="mt-2 max-w-3xl text-[13px] text-ink-700">{x.description}</p>
                  <div className="mt-2 text-[12px] text-ink-500">Title deed ref: {x.titleDeedRef ?? "—"} · Permit: {x.permitNumber ?? <span className="text-red-600">not provided</span>} · Photos: {x.images.length}</div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {x.images.length ? <div className="mt-2 flex gap-2">{x.images.slice(0, 6).map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="Submitted" className="h-16 w-20 rounded-lg object-cover" /></a>)}</div> : null}
                  {x.reviewedBy ? <div className="mt-2 text-[12px] text-ink-400">Reviewed by {x.reviewedBy}{x.reviewNote ? ` — “${x.reviewNote}”` : ""}{x.publishedPropertyId ? ` → ${x.publishedPropertyId}` : ""}</div> : null}
                </div>
                {x.status === "pending" ? (
                  <div className="flex flex-col gap-2">
                    <SubmissionApprove id={x.id} permit={x.permitNumber} agents={s.agents.filter((a) => a.active).map((a) => ({ id: a.id, name: a.name }))} buildings={s.buildings.filter((b) => b.communityId === x.communityId).map((b) => ({ slug: b.slug, name: b.name }))} />
                    <ActionButton url="/api/admin/submissions" body={{ id: x.id, decision: "reject" }} prompt="Reason for rejection (sent to audit log)" promptKey="note" label="Reject" variant="danger" />
                  </div>
                ) : null}
              </div>
            </div>
          );
        }) : <p className="text-ink-400">No submissions yet. Submit one from the public <a href="/sell" className="link">Sell</a> page.</p>}
      </div>
    </div>
  );
}
