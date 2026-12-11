import { ThemeSwitch } from "@/components/ThemeSwitch";
import { reportFormUrl } from "@/lib/data";

export function SiteFooter() {
  const url = reportFormUrl();
  return (
    <footer className="wrap site-footer">
      {url ? (
        <p>
          <a href={url} target="_blank" rel="noopener noreferrer">
            誤りの報告・項目の追加の提案
          </a>
        </p>
      ) : null}
      <p>
        <a href="https://lab-2.jp/" target="_blank" rel="noopener noreferrer">
          Lab_2 ↗
        </a>
      </p>
      <ThemeSwitch className="theme-switch-bottom" />
    </footer>
  );
}
