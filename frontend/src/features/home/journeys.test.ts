import { expect, test } from "vitest";
import { journeys, promptFor } from "./journeys";
import { sample } from "../../demo/preview";

journeys.forEach(({ topic, match }, i) => {
  test(topic + " walkthrough matches the catalogue in both modes", async () => {
    expect((await sample().search(promptFor(i, true)))[0].name).toBe(match);
    expect(promptFor(i, false)).toBe(match);
  });
});
test("preview key discovery and selectors use the same options", async () => {
  const db = sample();
  const { chats, embeddings } = await db.settings();
  expect(await db.key("sample", false)).toEqual({ chats, embeddings });
});
test("under is exclusive, up to is inclusive and the lower price cap wins", async () => {
  const db = sample();
  const names = async (query: string, cap?: number) =>
    (await db.chat(query, [], cap)).sources.map((row) => row.name);
  expect(await names("fruit under £0.50")).not.toContain("Apple");
  expect(await names("fruit up to £0.50")).toContain("Apple");
  expect(await names("fruit up to £0.50", 0.4)).not.toContain("Apple");
});
