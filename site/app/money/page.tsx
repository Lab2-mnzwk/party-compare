import type { Metadata } from "next";
import { MoneyView, type DonationRecord, type IncomeRecord } from "@/components/MoneyView";
import { loadCells, loadPartiesFile, loadPartyReadings, type Cell } from "@/lib/data";
import { originalPages, organizationValueKey } from "@/lib/figures";
import { INCOME_CATEGORIES, readIncomeValues } from "@/lib/money";
import "./money.css";

const description = "令和7年分の収入の割合と、企業・団体献金の主張と実態を並べる。";
const CORPORATE_KEY = "法人その他の団体からの寄附";
const CORPORATE_DONORS = "法人その他の団体";

export const metadata: Metadata = {
  title: "お金の流れ",
  description,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    title: "お金の流れ｜政党比較",
    description,
  },
};

function incomeRecord(cell: Cell | undefined): IncomeRecord {
  return {
    values: readIncomeValues(cell?.figures?.values),
    pages: Object.fromEntries(INCOME_CATEGORIES.map(({ key }) => [
      key, originalPages(cell?.figures, cell?.sources ?? [], key),
    ])),
    reason: cell?.summary?.trim() || "この項目の記録がありません。",
  };
}

function donationRecord(cell: Cell | undefined, positionTag: string): DonationRecord {
  const figures = cell?.figures;
  const hq = figures?.values?.[CORPORATE_KEY];
  const hasHq = typeof hq === "number";
  const donors = figures?.main_donors?.[CORPORATE_DONORS] ?? [];
  const org = figures?.political_funding_organization;
  const orgName = org?.name?.trim() ?? "";
  const namedOrg = orgName !== "" && orgName !== "なし";
  const orgAmount = org?.values?.[CORPORATE_KEY];
  return {
    positionTag,
    hqAmount: hasHq ? hq : null,
    hqPages: originalPages(figures, cell?.sources ?? [], CORPORATE_KEY),
    hqInKind: hasHq && donors.some((donor) => (donor.notes ?? "").includes("無償提供")),
    orgName: !hasHq || !namedOrg ? null : orgName,
    orgAmount: !hasHq || !namedOrg || typeof orgAmount !== "number" ? null : orgAmount,
    orgPages: originalPages(figures, cell?.sources ?? [], organizationValueKey(CORPORATE_KEY)),
    missing: !hasHq,
  };
}

export default function MoneyPage() {
  const partiesFile = loadPartiesFile();
  const incomeCells = new Map((loadCells("D01") ?? []).map((cell) => [cell.party, cell]));
  const donationCells = new Map((loadCells("D02b") ?? []).map((cell) => [cell.party, cell]));
  const claims = new Map((loadCells("M01") ?? []).map((cell) => [cell.party, cell.position_tag]));
  const income: Record<string, IncomeRecord> = {};
  const donations: Record<string, DonationRecord> = {};
  for (const party of partiesFile.parties) {
    income[party.id] = incomeRecord(incomeCells.get(party.id));
    donations[party.id] = donationRecord(donationCells.get(party.id), claims.get(party.id) || "記録がない");
  }

  return (
    <MoneyView
      parties={partiesFile.parties}
      readings={loadPartyReadings()}
      income={income}
      donations={donations}
      shugiinAsOf={partiesFile.diet_sources.shugiin.as_of}
      sangiinAsOf={partiesFile.diet_sources.sangiin.as_of}
    />
  );
}
