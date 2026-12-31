import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PageIcon } from "./PageIcon";
import { routeHref, routeIndex } from "./routes";
import pages from "./pages.json";
describe("Page definitions", () => {
  it("sets distinct titles and descriptions", () => {
    for (const key of ["title", "description", "slug"] as const)
      expect(new Set(pages.map((p) => p[key])).size).toBe(pages.length);
  });
  it.each(pages)(
    "maps $label to a fragment route and decorative icon",
    (page) => {
      const i = pages.indexOf(page);
      expect(routeHref(i)).toBe("#/" + page.slug);
      expect(routeIndex(routeHref(i))).toBe(i);
      expect(renderToStaticMarkup(<PageIcon view={i} />)).toContain(
        'aria-hidden="true"',
      );
    },
  );
});
