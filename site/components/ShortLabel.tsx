export function ShortLabel({ name, shortName }: { name: string; shortName: string }) {
  if (shortName === name) return <span className="keep-term">{shortName}</span>;
  return <abbr title={name}>{shortName}</abbr>;
}
