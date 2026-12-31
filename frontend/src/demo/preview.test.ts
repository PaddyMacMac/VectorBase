import { expect, test } from "vitest";
import { sample } from "./preview";

test("sample key check lists chat and embedding models", async () => {
  const found = await sample().key("made-up", false);
  expect(found.chats.length).toBeGreaterThan(0);
  expect(found.embeddings.length).toBeGreaterThan(0);
});

test("sample data is isolated from callers", async () => {
  const db = sample();
  const item = { name: "Test", price: 1, description: "Test", embedding: [1, 2, 3] };
  const created = await db.create(item);
  item.embedding[0] = 99;
  expect((await db.list()).find(p => p.id === created.id)?.embedding).toEqual([1, 2, 3]);
  const config = await db.settings();
  const draft = { ...config.selected };
  await db.configure(draft, false);
  draft.chatModel = "changed";
  expect((await db.settings()).selected.chatModel).toBe(config.selected.chatModel);
});
