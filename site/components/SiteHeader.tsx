import Link from "next/link";
import { ThemeSwitch } from "@/components/ThemeSwitch";

export function SiteHeader() {
  return (
    <header className="site-header">
      <a className="skip" href="#content">
        本文へ
      </a>
      <p className="site-name">
        <Link href="/">政党比較</Link>
      </p>
      <div className="header-tools">
        <nav className="site-nav" aria-label="サイト内">
          <Link href="/compare">比較表</Link>
          <Link href="/money">お金の流れ</Link>
          <Link href="/about">このサイトについて</Link>
        </nav>
        <ThemeSwitch className="theme-switch-header" />
      </div>
    </header>
  );
}
