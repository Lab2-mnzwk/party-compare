import type { OriginalPage } from "@/lib/figures";

export function OriginalPageLinks({ pages }: { pages: OriginalPage[] }) {
  return pages.length > 0 ? (
    <span className="original-pages">
      {pages.map(({ href, page }) => (
        <a key={href} href={href}>原本 p.{page}</a>
      ))}
    </span>
  ) : null;
}
