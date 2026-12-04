import type { Metadata } from "next";
import { SITE_ORIGIN } from "@/lib/site";

const siteName = "政党比較";
const socialImage = {
  url: `${SITE_ORIGIN}/social-card.png`,
  width: 1200,
  height: 630,
  alt: "政党比較。政治とお金、安全保障・原発・憲法などへの立場を、根拠とした資料へのリンクとともに一覧にしています。",
};

export function pageMetadata(path: string, name: string, description: string): Metadata {
  const url = new URL(path, SITE_ORIGIN).href;
  const title = path === "/" ? siteName : `${name}｜${siteName}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName,
      locale: "ja_JP",
      type: "website",
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: socialImage.url, alt: socialImage.alt }],
    },
  };
}
