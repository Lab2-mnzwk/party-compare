"use client";

import Link from "next/link";

const STAGE_LABELS = new Set(["AIが調査", "AIが照合", "作成者が確認", "確認中"]);

export function VerificationMark({ label }: { label: string }) {
  if (!STAGE_LABELS.has(label)) return label;
  return (
    <Link href="/about#verification" onClick={(event) => event.stopPropagation()}>
      {label}
    </Link>
  );
}
