"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useClientState } from "../layout/ClientState";

export function CompareRedirect() {
  const { compare } = useClientState();
  const router = useRouter();
  useEffect(() => { if (compare.length) router.replace(`/compare?ids=${compare.join(",")}`); }, [compare, router]);
  return null;
}
export function ClearCompare() {
  const { clearCompare } = useClientState();
  const router = useRouter();
  return <button onClick={() => { clearCompare(); router.push("/compare"); }} className="chip">Clear comparison</button>;
}
