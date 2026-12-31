import { describe, expect, it } from "vitest";
import { paths, routeIndex, primaryTabs, tabs } from "../navigation/routes";
import { makeNetwork, rotateNetwork, sceneBounds } from "../globe/neural";

describe("Mobile routes", () => {
  it("keeps every public deep link and falls back to Home", () => {
    for (const name of [
      "home",
      "catalogue",
      "assistant",
      "lab",
      "guide",
      "settings",
    ]) {
      expect(paths[routeIndex("#" + name)]).toBe(name);
    }
    expect(paths[routeIndex("#invalid")]).toBe("home");
    expect(paths[routeIndex("")]).toBe("home");
  });
  it("gives each destination one tab or a header shortcut", () => {
    const labels = primaryTabs.map((i) => tabs[i]);
    expect(labels).toEqual([
      "Home",
      "Catalogue",
      "AI assistant",
      "Vector lab",
      "How it works",
    ]);
    const menu = primaryTabs.map((i) => paths[i]);
    expect(new Set([...menu, "settings"]).size).toBe(tabs.length);
  });
});
describe("Neural splash", () => {
  it("connects the entire surface without self-links or duplicated edges", () => {
    const { nodes, links } = makeNetwork(218);
    const seen = new Set<number>([0]);
    for (const [a, b] of links) {
      expect(a).toBeLessThan(b);
    }
    expect(new Set(links.map((l) => l.join(","))).size).toBe(links.length);
    for (
      let round = 0;
      round < nodes.length && seen.size < nodes.length;
      round++
    ) {
      for (const [a, b] of links) {
        if (seen.has(a) || seen.has(b)) {
          seen.add(a);
          seen.add(b);
        }
      }
    }
    expect(seen.size).toBe(nodes.length);
  });
  it("rotates in three dimensions and preserves each point's radius", () => {
    const { nodes } = makeNetwork(110);
    const points = nodes.map((n) => ({ ...n }));
    rotateNetwork(nodes, points, 2.45, 0.4, -0.3);
    expect(points[42].z).not.toBeCloseTo(nodes[42].z);
    for (const p of points) expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1, 8);
  });
  it.each([
    [290, 226],
    [358, 254],
    [559, 295],
  ])("centres the phone artwork at %ipx", (w, h) => {
    const { x, y, radius: r } = sceneBounds(w, h, true);
    expect(x).toBe(w / 2);
    expect(y - r).toBeGreaterThan(0);
    expect(x - 1.6 * r).toBeGreaterThan(0);
    expect(y + r).toBeLessThan(h * 0.75);
  });
  it.each([
    [690, 380],
    [910, 410],
    [1272, 492],
  ])("positions the core clear of the desktop headline at %ipx", (w, h) => {
    const { x, radius } = sceneBounds(w, h, false);
    expect(x - radius).toBeGreaterThan(w * 0.55);
    expect(x + radius).toBeLessThan(w);
  });
});
