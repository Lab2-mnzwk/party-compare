"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitch } from "@/components/ThemeSwitch";

const NAV_LINKS = [
  { href: "/compare", label: "比較表" },
  { href: "/money", label: "お金の流れ" },
  { href: "/about", label: "このサイトについて" },
] as const;

function isCurrentPath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname === `${href}/`;
}

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <a className="skip" href="#content">
        本文へ
      </a>
      <p className="site-name">
        <Link href="/" aria-current={isCurrentPath(pathname, "/") ? "page" : undefined}>
          政党比較
        </Link>
      </p>
      <div className="header-tools">
        <nav className="site-nav" aria-label="サイト内">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isCurrentPath(pathname, link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <ThemeSwitch className="theme-switch-header" />
      </div>
    </header>
  );
}
