import { reportFormUrl } from "@/lib/data";

export function SiteFooter() {
  const url = reportFormUrl();
  if (!url) return null;
  return (
    <footer className="wrap site-footer">
      <p>
        <a href={url}>誤りの報告・項目の追加の提案</a>
      </p>
    </footer>
  );
}
