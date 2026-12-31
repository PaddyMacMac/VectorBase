import type { Product } from "../../api/api";

export function filterProducts(rows: readonly Product[], filter: string, sort: string): Product[] {
  const query = filter.trim().toLowerCase();
  const matched = rows.filter((p) =>
    (p.name + " " + p.description)
      .toLowerCase()
      .includes(query),
  );
  matched.sort((a, b) =>
    sort === "Name"
      ? a.name.localeCompare(b.name)
      : sort === "Newest"
        ? b.id - a.id
        : sort === "Price ↑"
          ? a.price - b.price
          : sort === "Price ↓"
            ? b.price - a.price
            : a.id - b.id,
  );
  return matched;
}
