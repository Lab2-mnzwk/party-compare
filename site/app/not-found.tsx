import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ページが見つかりません",
  description: "指定されたページはありません。",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <h1>ページが見つかりません</h1>
      <p>アドレスを確認してください。</p>
    </>
  );
}
