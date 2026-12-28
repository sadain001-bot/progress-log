import type { Metadata } from "next";
import { SavedView } from "@/components/misc/SavedView";

export const metadata: Metadata = { title: "Saved Properties & Buildings", robots: { index: false } };
export default function SavedPage() {
  return <div className="container py-10"><h1 className="h-display text-[34px]">Saved</h1><p className="mt-1 text-ink-500">Favourites are stored on this device, and synced to your account when you are logged in.</p><SavedView /></div>;
}
