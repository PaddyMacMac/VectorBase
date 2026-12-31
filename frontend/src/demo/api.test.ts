import { expect, it, vi } from "vitest";
import { distance, xyz } from "../api/api";
import { sample } from "./preview";

it.each([
  ["0", "0", "0"],
  ["1", "1"],
  ["Infinity", "1", "0"],
  ["NaN", "0", "0"],
])("invalid coordinates %s", (...xs) => {
  const form = new FormData();
  xs.forEach((x) => form.append("xyz", x));
  expect(() => xyz(form)).toThrow();
});
it("compares angles", () => {
  expect(distance([1, 0, 0], [3, 0, 0])).toBe(0);
  expect(distance([1, 0, 0], [-3, 0, 0])).toBe(2);
});
it("respects sample budgets", async () => {
  const db = sample();
  expect((await db.search("fruit", 0.35)).map((x) => x.name)).toEqual([
    "Banana",
  ]);
  expect((await db.search("drive nails"))[0].name).toBe("Hammer");
});
it("excludes the source product", async () => {
  const hits = await sample().similar(1);
  expect(hits.some((h) => h.name === "Apple")).toBe(false);
  expect(hits[0].name).toBe("Pear");
});
it("creates, edits and removes products", async () => {
  const db = sample();
  const p = await db.create({
    name: "Mug",
    price: 1,
    description: "Tea",
    embedding: null,
  });
  await expect(db.create(p)).rejects.toThrow();
  await db.price(p.id, 2.5);
  await db.describe(p.id, "Hot chocolate");
  expect((await db.list())[0]).toMatchObject({
    price: 2.5,
    description: "Hot chocolate",
  });
  await db.remove(p.id);
  expect((await db.list()).some((x) => x.id === p.id)).toBe(false);
});
it("includes source products in sample chat", async () => {
  const reply = await sample().chat("Fruit under £1", []);
  expect(reply.sources.length).toBeGreaterThan(0);
  expect(reply.sources.every((x) => x.price < 1)).toBe(true);
});
it("tests draft models without changing the active selection", async () => {
  const db = sample();
  const { selected, chats } = await db.settings();
  const draft = { ...selected, chatModel: chats[1] };
  expect(await db.check(draft)).toEqual({ chatOk: true, embeddingOk: true });
  expect((await db.settings()).selected).toEqual(selected);
  expect((await db.configure(draft, false)).counts.pending).toBe(0);
  expect((await db.status()).chatModel).toBe(draft.chatModel);
});
it("simulates pgvector, reindex confirmation and refresh progress", async () => {
  vi.useFakeTimers();
  try {
    const db = sample();
    expect(await db.database()).toMatchObject({
      databaseName: "tutorial",
      distance: 1,
    });
    const { selected, embeddings } = await db.settings();
    const draft = { ...selected, embeddingModel: embeddings[1] };
    await expect(db.configure(draft, false)).rejects.toThrow();
    expect((await db.configure(draft, true)).counts.indexed).toBe(0);
    vi.advanceTimersByTime(5000);
    expect((await db.settings()).counts.pending).toBe(0);
    const { counts } = await db.regenerate(draft.embeddingModel);
    expect(counts.indexed).toBe(counts.total);
    expect(counts.pending).toBe(counts.total);
    await expect(db.regenerate(draft.embeddingModel)).rejects.toThrow();
    vi.advanceTimersByTime(5000);
    expect((await db.settings()).counts.forced).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
