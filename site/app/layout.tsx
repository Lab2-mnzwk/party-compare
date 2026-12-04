import { SiteAnalytics } from "@/components/SiteAnalytics";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import "./globals.css";

const themeBoot = `(function(){try{var v=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(v==="light"||v==="dark"||v==="system"){document.documentElement.setAttribute("data-theme",v);}else{document.documentElement.setAttribute("data-theme","system");}}catch(e){document.documentElement.setAttribute("data-theme","system");}})();`;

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
        <SiteAnalytics />
      </body>
    </html>
  );
}
