import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import MobileShell from "@/components/MobileShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "BillPro – Billing & Invoices",
  description: "Mobile-first billing and invoice PWA with custom letterheads.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "BillPro", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#1e3a8a",
};

// Print-safe + Malayalam-capable web fonts for the letterhead font selector.
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&family=Lato:wght@400;700&family=Noto+Sans:wght@400;700&family=Noto+Sans+Malayalam:wght@400;700&family=Manjari:wght@400;700&display=swap";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONT_HREF} />
      </head>
      <body className="bg-slate-200 text-slate-900 antialiased">
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  );
}
