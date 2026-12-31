import type { Gateway, Product, Hit } from "../api/api";
import { distance, money } from "../shared/lib/values";

const snapshot = (product: Product): Product => ({
  ...product,
  embedding: product.embedding?.slice() ?? null,
});

// Browser-only example. Local word matching illustrates the workflow without a provider.
export function sample(): Gateway {
  const seed: [string, number, string, number[]][] = [
    [
      "Apple",
      0.5,
      "Crisp red fruit for snacks, salads or baking.",
      [1, 0.9, 0],
    ],
    [
      "Banana",
      0.3,
      "Sweet yellow fruit for a quick snack or a smoothie.",
      [0.9, 1, 0],
    ],
    [
      "Hammer",
      9.99,
      "Claw hammer for driving nails into wood and pulling them out.",
      [0, 0.1, 1],
    ],
    [
      "Headphones",
      79,
      "Over-ear audio for music and quiet listening on the train.",
      [0.21, 0.45, 0.82],
    ],
    [
      "Avocado",
      1.75,
      "Creamy green fruit for salads and toast.",
      [0.88, 0.79, 0.12],
    ],
    [
      "Camera",
      249,
      "Compact digital camera for travel photography.",
      [0.25, 0.42, 0.95],
    ],
    [
      "Running shoes",
      64.95,
      "Lightweight footwear for jogging and exercise.",
      [0.48, 0.22, 0.68],
    ],
    [
      "Coffee",
      3.25,
      "Roasted coffee beans for a morning drink.",
      [0.75, 0.54, 0.19],
    ],
    ["Orange", 0.65, "Citrus fruit for juice and snacks.", [0.96, 0.91, 0.04]],
    [
      "Wrench",
      8,
      "An adjustable tool for turning nuts and bolts.",
      [0.05, 0.12, 0.94],
    ],
    ["Laptop", 899, "Portable computer for work and study.", [0.3, 0.4, 0.92]],
    ["Pear", 0.7, "Juicy fruit for snacks and salads.", [0.98, 0.89, 0]],
  ];
  let rows: Product[] = seed.map(
    ([name, price, description, embedding], i) => ({
      id: i + 1,
      name,
      price,
      description,
      embedding,
      indexed: true,
    }),
  );
  let next = rows.length + 1;
  const groups = [
    ["hammer", "nail", "wood", "diy", "tool", "repair", "wrench"],
    [
      "food",
      "fruit",
      "snack",
      "smoothie",
      "apple",
      "banana",
      "pear",
      "orange",
      "avocado",
      "fresh",
    ],
    ["headphones", "audio", "music", "listen", "noise"],
    ["shoe", "running", "jog", "exercise", "run"],
    ["camera", "photo", "photography", "picture"],
    ["computer", "laptop", "study"],
    ["coffee", "drink", "wake"],
  ];
  function rank(text: string, budget = Infinity): Hit[] {
    const words =
      text
        .toLowerCase()
        .match(/[a-z]{3,}/g)
        ?.filter(
          (w) =>
            ![
              "and",
              "for",
              "the",
              "what",
              "with",
              "this",
              "some",
              "which",
              "find",
              "can",
              "under",
              "how",
              "much",
              "that",
              "are",
              "into",
              "cheap",
              "something",
              "show",
            ].includes(w),
        ) || [];
    const results = rows
      .filter((r) => r.price <= budget)
      .map((r) => {
        const doc = (r.name + " " + r.description).toLowerCase();
        const score = words.reduce(
          (s, w) =>
            s +
            (doc.includes(w)
              ? 4
              : groups.some(
                    (g) =>
                      g.some((x) => w.startsWith(x)) &&
                      g.some((x) => doc.includes(x)),
                  )
                ? 1
                : 0),
          0,
        );
        return { ...snapshot(r), distance: 1 / (1 + score) };
      });
    return results
      .filter((r) => r.distance < 1)
      .sort((a, b) => a.distance - b.distance || a.price - b.price)
      .slice(0, 6);
  }
  const manual = (v: readonly number[]) =>
    rows
      .flatMap((r) =>
        r.embedding ? [{ ...snapshot(r), distance: distance(v, r.embedding) }] : [],
      )
      .sort((a, b) => a.distance - b.distance);
  let selected = {
    chatModel: "gemini-3.5-flash-lite",
    embeddingModel: "gemini-embedding-2",
  };
  let started = -1,
    refreshing = false;
  const status = async () => ({
    enabled: true,
    paused: false,
    dimensions: 768,
    ...selected,
  });
  const settings = async () => {
    const total = rows.length;
    const pending =
      started < 0
        ? 0
        : Math.max(0, total - Math.floor((Date.now() - started) / 380));
    return {
      selected: { ...selected },
      enabled: true,
      paused: false,
      chats: [
        "gemini-3.5-flash-lite",
        "gemini-3.6-flash",
        "gemini-3.1-flash-lite",
      ],
      embeddings: ["gemini-embedding-2", "gemini-embedding-001"],
      counts: {
        total,
        indexed: refreshing ? total : total - pending,
        pending,
        forced: refreshing ? pending : 0,
      },
    };
  };
  return {
    settings,
    key: async () => {
      const { chats, embeddings } = await settings();
      return { chats, embeddings };
    },
    database: async () => ({
      databaseName: "tutorial",
      extensionVersion: "sample",
      distance: 1,
    }),
    check: async () => ({ chatOk: true, embeddingOk: true }),
    configure: async (pair, confirmed) => {
      if (selected.embeddingModel !== pair.embeddingModel) {
        if (!confirmed) throw Error("Confirm reindexing first.");
        refreshing = false;
        started = Date.now();
      }
      selected = { ...pair };
      return settings();
    },
    regenerate: async (model) => {
      if (model !== selected.embeddingModel || (await settings()).counts.forced)
        throw Error("Check the model and refresh status.");
      refreshing = true;
      started = Date.now();
      return settings();
    },
    list: async () => rows.map(snapshot),
    status,
    retry: status,
    create: async (item) => {
      if (rows.some((p) => p.name === item.name))
        throw Error("A product with that name already exists.");
      const p = snapshot({ ...item, id: next++, indexed: true });
      rows = [p, ...rows];
      return snapshot(p);
    },
    remove: async (id) => {
      rows = rows.filter((p) => p.id !== id);
    },
    describe: async (id, description) => {
      rows = rows.map((p) => (p.id === id ? { ...p, description } : p));
    },
    price: async (id, price) => {
      rows = rows.map((p) => (p.id === id ? { ...p, price } : p));
    },
    search: async (text, budget) => rank(text, budget),
    similar: async (id) => {
      const item = rows.find((r) => r.id === id);
      if (!item) throw Error("Product not found.");
      return (
        item.embedding
          ? manual(item.embedding)
          : rank(item.name + " " + item.description)
      )
        .filter((p) => p.id !== id)
        .slice(0, 5);
    },
    manual: async (v, n) => manual(v).slice(0, n),
    chat: async (text, history, budget) => {
      const limit = text.match(/(under|below|up to)\s*£?(\d+(?:\.\d+)?)/i);
      const max = limit
        ? Math.min(
            (Math.round(Number(limit[2]) * 100) -
              (limit[1].toLowerCase() === "up to" ? 0 : 1)) /
              100,
            budget ?? Infinity,
          )
        : budget;
      let sources = rank(text, max);
      if (!sources.length && history.length)
        sources = rank(
          history.filter((t) => t.role === "user").at(-1)?.text || "",
          max,
        );
      if (/cheap|lowest|least/i.test(text))
        sources.sort((a, b) => a.price - b.price);
      sources = sources.slice(0, 3);
      const reply = sources.length
        ? sources
            .map((p) => p.name + " (" + money(p.price) + ") — " + p.description)
            .join("\n")
        : "No sample match. Try asking about fruit, tools or headphones.";
      return { reply, sources };
    },
  };
}
