"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function OrderAwareLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const [suffix, setSuffix] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const order = params.get("order");
    const next = new URLSearchParams();
    const allowTag = href.startsWith("/items/");
    if (order === "yomi" || order === "seats" || order === "random" || (allowTag && order === "tag")) {
      next.set("order", order);
    }
    if (order === "random") {
      const seed = params.get("seed");
      if (seed && /^\d+$/.test(seed)) next.set("seed", seed);
    }
    const query = next.toString();
    setSuffix(query ? `?${query}` : "");
  }, [href]);

  return <Link href={`${href}${suffix}`}>{children}</Link>;
}
