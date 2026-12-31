import { expect, it } from "vitest";
import { filterProducts } from "./catalogue";
import type { Product } from "../../api/api";

const rows: readonly Product[] = [
  { id: 2, name: "Pear", description: "Fruit", price: 2, embedding: null, indexed: false },
  { id: 1, name: "Apple", description: "Fruit", price: 1, embedding: null, indexed: false },
];
it("filters names and descriptions without mutating the catalogue", () => {
  expect(filterProducts(rows, " FRUIT ", "Name").map(p => p.id)).toEqual([1, 2]);
  expect(filterProducts(rows, "pear", "Product ID").map(p => p.id)).toEqual([2]);
  expect(rows.map(p => p.id)).toEqual([2, 1]);
});
it("sorts prices and newest products", () => {
  expect(filterProducts(rows, "", "Price ↑").map(p => p.id)).toEqual([1, 2]);
  expect(filterProducts(rows, "", "Price ↓").map(p => p.id)).toEqual([2, 1]);
  expect(filterProducts(rows, "", "Newest").map(p => p.id)).toEqual([2, 1]);
});
