import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const description =
  "政治とお金の流れ、安全保障・原発・憲法などへの立場を、根拠つきで並べる。";

export const metadata: Metadata = {
  title: {
    default: "政党比較",
    template: "%s｜政党比較",
  },
  description,
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    title: "政党比較",
    description,
    locale: "ja_JP",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <SiteHeader />
        <main id="content" className="wrap">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
