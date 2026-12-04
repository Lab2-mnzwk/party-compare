import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import "./globals.css";

const description =
  "政治とお金の流れ、安全保障・原発・憲法などへの立場を、根拠とした資料へのリンクとともに並べています。";

const themeBoot = `(function(){try{var v=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(v==="light"||v==="dark"||v==="system"){document.documentElement.setAttribute("data-theme",v);}else{document.documentElement.setAttribute("data-theme","system");}}catch(e){document.documentElement.setAttribute("data-theme","system");}})();`;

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
    <html lang="ja" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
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
