import Link from "next/link";
import { describeModel, formatDate, verificationLabel, type ModelLabelRule } from "@/lib/labels";

type Props = {
  status: string;
  verifier: string | null;
  researcher: string | null;
  checkedAt: string | null;
  modelLabels: ModelLabelRule[];
};

export function VerificationLine({ status, verifier, researcher, checkedAt, modelLabels }: Props) {
  const stage = verificationLabel(status, verifier);
  const research = researcher?.trim() ? describeModel(researcher, modelLabels) : "記録なし";
  const check = describeModel(verifier, modelLabels);
  return (
    <p className="verify-line">
      確認：
      <Link href="/about#verification">{stage}</Link>
      （調査 {research}／照合 {check}／{formatDate(checkedAt)}）
    </p>
  );
}
