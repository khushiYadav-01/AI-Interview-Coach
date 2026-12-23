export function BulletList({ items, lang }: { items: string[]; lang?: string }) {
  return (
    <ul lang={lang}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
