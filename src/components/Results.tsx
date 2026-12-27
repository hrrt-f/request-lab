import type { Copy } from "../copy";
import type { SearchResult } from "../lib/catalog";

export function Results({ data, old, t }: { data?: SearchResult; old?: boolean; t: Copy }) {
  if (!data) return null;
  if (data.total === 0) return <p className="none">{t.none}</p>;
  return (
    <ul className={old ? "results old" : "results"}>
      {data.items.map((item) => (
        <li key={item.name}>
          <b>{item.name}</b>
          <span>{item.detail}</span>
          <data value={item.price}>${item.price}</data>
        </li>
      ))}
    </ul>
  );
}
