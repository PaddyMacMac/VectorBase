import pages from "./pages.json";

export function updateMetadata(view: number) {
  const { title, description } = pages[view];
  document.title = title;
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
    document.head.querySelector(selector)?.setAttribute("content", description);
  }
  for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
    document.head.querySelector(selector)?.setAttribute("content", title);
  }
}
