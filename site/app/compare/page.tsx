import type { Metadata } from "next";
import { CompareView } from "@/components/CompareView";
import { groupItems, loadCells, loadItemsFile, loadModelLabels, loadPartiesFile, loadPartyReadings, reportFormUrl } from "@/lib/data";
import "./compare.css";

const description = "選んだ党と項目の区分を、一つの表で見る。";

export const metadata: Metadata = {
  title: "比較表",
  description,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    title: "比較表｜政党比較",
    description,
  },
};

export default function ComparePage() {
  const itemsFile = loadItemsFile();
  const partiesFile = loadPartiesFile();
  const groups = groupItems(itemsFile.items).map((group) => ({
    category: group.category,
    items: group.items.map((item) => ({
      id: item.id,
      name: item.name,
      short_name: item.short_name,
    })),
  }));
  const cells = itemsFile.items.flatMap((item) => {
    const loaded = loadCells(item.id);
    if (!loaded) return [];
    return loaded.map((cell) => ({
      party: cell.party,
      item: cell.item,
      summary: cell.summary,
      position_tag: cell.position_tag,
      sources: (cell.sources ?? []).map((source) => ({
        url: source.url,
        title: source.title,
        publisher: source.publisher,
        source_type: source.source_type,
        published_at: source.published_at,
        excerpt: source.excerpt,
      })),
      status: cell.status,
      checked_at: cell.checked_at,
      researcher: cell.researcher,
      verifier: cell.verifier,
    }));
  });

  return (
    <CompareView
      groups={groups}
      parties={partiesFile.parties}
      readings={loadPartyReadings()}
      cells={cells}
      modelLabels={loadModelLabels()}
      formUrl={reportFormUrl()}
      shugiinAsOf={partiesFile.diet_sources.shugiin.as_of}
      sangiinAsOf={partiesFile.diet_sources.sangiin.as_of}
    />
  );
}
