import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ClientStateProvider } from "@/components/layout/ClientState";
import { getSession } from "@/lib/server/auth";
import { can } from "@/lib/rbac";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — Dubai Real Estate, Beyond the Listing`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: { type: "website", siteName: SITE.name, title: `${SITE.name} — Dubai Real Estate Intelligence`, description: SITE.description },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { themeColor: "#0B2545", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html lang="en-AE">
      <body>
        <ClientStateProvider loggedIn={!!session}>
          <div className="bg-fuchsia-50 text-center text-[11.5px] font-medium text-fuchsia-800">
            <div className="container py-1.5">DEMO platform — listings, buildings, prices and trends are fictional sample data. <a href="/data-sources" className="underline">How our data works</a></div>
          </div>
          <Header session={session ? { name: session.name, role: session.role, isStaff: can(session.role, "admin.access") } : null} />
          <main id="main">{children}</main>
          <Footer />
        </ClientStateProvider>
      </body>
    </html>
  );
}
