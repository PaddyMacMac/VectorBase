import { request } from "./request";
import { sample } from "../demo/preview";
export type Item = {
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly embedding: readonly number[] | null;
};
export type Product = Item & { readonly id: number; readonly indexed: boolean };
export type Hit = Omit<Item, "embedding"> & { readonly id: number; readonly distance: number };
export type Turn = { readonly role: "user" | "assistant"; readonly text: string };
export type Answer = { readonly reply: string; readonly sources: Hit[] };
export type Status = {
  readonly enabled: boolean;
  readonly paused: boolean;
  readonly chatModel: string;
  readonly embeddingModel: string;
  readonly dimensions: number;
};
export { money, distance, xyz } from "../shared/lib/values";
export const demo = import.meta.env.MODE === "demo";
export type Selection = { readonly chatModel: string; readonly embeddingModel: string };
export type Configuration = {
  readonly keyMode?: "normal" | "environment" | "disabled";
  readonly selected: Selection;
  readonly chats: string[];
  readonly embeddings: string[];
  readonly enabled: boolean;
  readonly paused: boolean;
  readonly counts: { total: number; indexed: number; pending: number; forced: number };
};
export type Probe = { chatOk: boolean; embeddingOk: boolean };
export type Database = {
  readonly databaseName: string;
  readonly extensionVersion: string;
  readonly distance: number;
};
const live = {
  key: (key: string, save: boolean) =>
    request<{ chats: string[]; embeddings: string[] }>(
      "ai/settings/key",
      "POST",
      { key, save },
    ),
  settings: () => request<Configuration>("ai/settings"),
  database: () => request<Database>("ai/settings/database"),
  check: (selection: Selection) =>
    request<Probe>("ai/settings/test", "POST", selection),
  configure: (selection: Selection, confirmReindex: boolean) =>
    request<Configuration>("ai/settings", "PUT", { selection, confirmReindex }),
  regenerate: (embeddingModel: string) =>
    request<Configuration>("ai/settings/regenerate", "POST", {
      embeddingModel,
      confirm: true,
    }),
  status: () => request<Status>("ai/status"),
  retry: () => request<Status>("ai/retry", "POST", {}),
  list: () => request<Product[]>("products"),
  create: (p: Item) => request<Product>("products", "POST", p),
  remove: (id: number) => request<void>("products/" + id, "DELETE"),
  price: (id: number, v: number) =>
    request<void>("products/" + id + "/price?price=" + v, "PUT"),
  describe: (id: number, description: string) =>
    request<void>("products/" + id + "/description", "PUT", { description }),
  search: (text: string, budget?: number) =>
    request<Hit[]>("ai/search", "POST", { text, budget }),
  manual: (v: number[], n: number) =>
    request<Hit[]>("products/search?limit=" + n, "POST", v),
  similar: (id: number) => request<Hit[]>("products/" + id + "/similar"),
  chat: (text: string, history: Turn[], budget?: number) =>
    request<Answer>("ai/chat", "POST", { text, history, budget }),
};
export type Gateway = typeof live;

export const api = demo ? sample() : live;

/** Set VITE_PUBLIC_SITE=true when hosting for the public: hides settings and product editing. */
export const publicSite = import.meta.env.VITE_PUBLIC_SITE === "true";
