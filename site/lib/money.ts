import { formatAmount, formatShare } from "@/lib/labels";

export const INCOME_CATEGORIES = [
  { key: "政党交付金", color: "var(--money-grant)" },
  { key: "企業団体献金", color: "var(--money-corporate)" },
  { key: "党費", color: "var(--money-dues)" },
  { key: "機関紙等事業収入", color: "var(--money-business)" },
  { key: "個人寄付", color: "var(--money-individual)" },
  { key: "その他", color: "var(--money-other)" },
] as const;

export type IncomeKey = (typeof INCOME_CATEGORIES)[number]["key"];
export type IncomeValues = Record<IncomeKey, number>;

const GRANT_KEY: IncomeKey = "政党交付金";
const JCP_ID = "jcp";

export function readIncomeValues(values: Record<string, number> | undefined): IncomeValues | null {
  if (!values) return null;
  const parsed = {} as IncomeValues;
  for (const category of INCOME_CATEGORIES) {
    const amount = values[category.key];
    if (typeof amount !== "number") return null;
    parsed[category.key] = amount;
  }
  return parsed;
}

export function incomeTotal(values: IncomeValues): number {
  return INCOME_CATEGORIES.reduce((sum, category) => sum + values[category.key], 0);
}

export function shareText(amount: number, total: number): string {
  return formatShare(amount, total);
}

export function okuText(total: number): string {
  const value = Math.round(total / 10_000_000) / 10;
  return `${value.toFixed(1)}億円`;
}

export function yenText(amount: number): string {
  return formatAmount(amount, "円");
}

export function grantAside(partyId: string, values: IncomeValues): string {
  if (partyId === JCP_ID) return "不受給";
  return shareText(values[GRANT_KEY], incomeTotal(values));
}

export function categoryShareText(partyId: string, key: IncomeKey, values: IncomeValues): string {
  if (partyId === JCP_ID && key === GRANT_KEY) return "不受給";
  return shareText(values[key], incomeTotal(values));
}

export function incomeAriaLabel(partyName: string, partyId: string, values: IncomeValues): string {
  const parts = INCOME_CATEGORIES.map(
    (category) => `${category.key} ${categoryShareText(partyId, category.key, values)}`,
  );
  return `${partyName}。${parts.join("、")}`;
}
