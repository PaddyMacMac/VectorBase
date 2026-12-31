import { afterEach, expect, it, vi } from "vitest";
import { request } from "./request";

afterEach(() => vi.unstubAllGlobals());

it("sends JSON to the relative REST endpoint", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ id: 1 }));
  vi.stubGlobal("fetch", fetcher);
  expect(await request("products", "POST", { name: "Mug" })).toEqual({ id: 1 });
  expect(fetcher).toHaveBeenCalledWith("/api/products", expect.objectContaining({
    method: "POST", body: '{"name":"Mug"}', headers: { "Content-Type": "application/json" },
  }));
});
it("handles empty successful responses", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  expect(await request("products/1", "DELETE")).toBeUndefined();
});
it("preserves REST problem details", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ detail: "Invalid price" }, { status: 400 })));
  await expect(request("products")).rejects.toThrow("Invalid price");
});
it("reports malformed JSON and network failures", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>")));
  await expect(request("products")).rejects.toThrow("invalid JSON");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  await expect(request("products")).rejects.toThrow("failed or timed out");
});
