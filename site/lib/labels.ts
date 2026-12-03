export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "日付の記載なし";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return `${Number(match[1])}年${Number(match[2])}月${Number(match[3])}日`;
}

export function formatAmount(amount: number, unit: string): string {
  const formatted = Number.isFinite(amount) ? amount.toLocaleString("ja-JP") : String(amount);
  return `${formatted}${unit}`;
}

export function formatShare(amount: number, total: number): string {
  if (!Number.isFinite(total) || total === 0) return "—";
  const pct = Math.round((amount / total) * 1000) / 10;
  return `${pct.toFixed(1)}％`;
}

export function missingCellLabel(itemId: string): string {
  return itemId === "D03" ? "準備中" : "記録なし";
}

export function missingVerificationLabel(itemId: string): string {
  return itemId === "D03" ? "—" : "記録なし";
}

export function verificationLabel(status: string, verifier: string | null | undefined): string {
  const hasVerifier = typeof verifier === "string" && verifier.trim() !== "";
  if (status === "verified") return "作成者が確認";
  if (status === "needs_check") return "確認中";
  if (status === "researched" || status === "not_stated") {
    return hasVerifier ? "AIが照合" : "AIが調査";
  }
  return status;
}

export type ModelLabelRule = {
  match: string[];
  label: string;
};

export function describeModel(value: string | null | undefined, rules: ModelLabelRule[]): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "なし";
  const lower = raw.toLowerCase();
  for (const rule of rules) {
    if (rule.match.some((word) => lower.includes(word.toLowerCase()))) {
      return `${rule.label}（${raw}）`;
    }
  }
  return raw;
}

export function verifierName(verifier: string | null | undefined): string {
  if (typeof verifier === "string" && verifier.trim() !== "") return verifier.trim();
  return "なし";
}
